import { NextResponse } from "next/server"
import { connectDB } from "@/lib/db/mongoose"
import { Conference } from "@/lib/db/models/Conference"
import { Committee } from "@/lib/db/models/Committee"
import { User } from "@/lib/db/models/User"
import { Registration } from "@/lib/db/models/Registration"
import { RegistrationRequest } from "@/lib/db/models/RegistrationRequest"
import { CredentialOutbox } from "@/lib/db/models/CredentialOutbox"
import { requireConferenceAdmin } from "@/lib/api-helpers"
import { logAudit } from "@/lib/audit"
import { generatePassword, nextDelegateCode } from "@/lib/delegate-codes"
import { sendCredentialEmail, isEmailConfigured } from "@/lib/email"
import bcrypt from "bcryptjs"
import crypto from "crypto"
import { broadcast } from "@/lib/sse"

function conferenceSubtitle(c: { venue?: string; startDate?: Date | string; endDate?: Date | string } | null): string {
  if (!c) return ""
  const venue = (c.venue || "").split(",")[0].trim()
  const parts: string[] = []
  if (venue) parts.push(venue)
  if (c.startDate) {
    const fmt = new Intl.DateTimeFormat("en-IN", { month: "short", day: "numeric", year: "numeric" })
    const start = new Date(c.startDate)
    const end = c.endDate ? new Date(c.endDate) : undefined
    const startStr = fmt.format(start)
    const endStr = end ? fmt.format(end) : ""
    const sameMonth = start && end && start.getFullYear() === end.getFullYear() && start.getMonth() === end.getMonth()
    const range = sameMonth
      ? `${startStr.split(",")[0].split(" ")[0]} ${start.getDate()}–${end.getDate()}, ${start.getFullYear()}`
      : `${startStr} – ${endStr}`
    parts.push(range)
  }
  return parts.join(" · ")
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const { action } = await req.json()
  if (!action || !["approve", "reject"].includes(action)) {
    return NextResponse.json({ error: "action must be approve or reject" }, { status: 400 })
  }

  await connectDB()

  const request = await RegistrationRequest.findById(id)
  if (!request) return NextResponse.json({ error: "Request not found" }, { status: 404 })
  if (request.status !== "waiting") {
    return NextResponse.json({ error: `This request was already ${request.status}` }, { status: 409 })
  }

  const conferenceId = request.conference.toString()
  const auth = await requireConferenceAdmin(conferenceId)()
  if ("error" in auth) return auth.error

  const committee = await Committee.findById(request.committee)
  const conference = await Conference.findById(conferenceId).lean()

  if (action === "reject") {
    request.status = "rejected"
    request.rejectedAt = new Date()
    await request.save()

    logAudit({
      userId: auth.session.user.id,
      action: "registration_rejected",
      resource: "registration_request",
      resourceId: id,
      details: `${request.name} (${request.email}) — ${committee?.name || "unknown committee"}`,
      ip: req.headers.get("x-forwarded-for") || "",
    })

    try { broadcast(conferenceId, "registration_requests", { requestId: id }) } catch {}

    return NextResponse.json({ success: true, status: "rejected" })
  }

  // ─── Approve ────────────────────────────────────────
  // Re-check quota at approval time (requests may have raced)
  const config = conference?.committeeConfigs?.find((c: { level: string }) => c.level === "district")
  const max = config?.maxDelegates ?? 25
  const approvedCount = await Registration.countDocuments({
    conference: conferenceId,
    committee: request.committee,
  })
  const inFlight = await RegistrationRequest.countDocuments({
    conference: conferenceId,
    committee: request.committee,
    status: { $in: ["waiting", "approved"] },
  })
  if (approvedCount + inFlight >= max) {
    return NextResponse.json({ error: "Quota full for this committee" }, { status: 409 })
  }

  const password = generatePassword()
  const hashed = await bcrypt.hash(password, 12)
  const delegateCode = await nextDelegateCode(conferenceId, committee?.name || "")

  const user = await User.create({
    email: request.email,
    password: hashed,
    name: request.name,
    role: "delegate",
    phone: request.phone,
    organization: request.organization || committee?.name,
    designation: request.designation || undefined,
    delegateCode,
  })

  const qrCode = crypto.randomBytes(16).toString("hex")
  await Registration.create({
    conference: conferenceId,
    delegate: user._id,
    committee: request.committee,
    qrCode,
    delegateCode,
    status: "approved",
  })

  // Queue credentials for the mass-mailer flow
  await CredentialOutbox.updateOne(
    { conference: conferenceId, delegate: user._id },
    {
      $set: {
        email: user.email,
        name: user.name,
        committeeName: committee?.name || "",
        password,
        status: "queued",
        generatedAt: new Date(),
      },
      $setOnInsert: { createdAt: new Date() },
    },
    { upsert: true }
  )

  request.status = "approved"
  request.delegate = user._id
  request.delegateCode = delegateCode
  request.generatedPassword = password
  request.approvedBy = auth.session.user.id
  request.approvedAt = new Date()
  await request.save()

  logAudit({
    userId: auth.session.user.id,
    action: "delegate.approved",
    resource: "registration_request",
    resourceId: id,
    details: `${request.name} (${request.email}) approved as ${delegateCode} for ${committee?.name || "unknown committee"}`,
    ip: req.headers.get("x-forwarded-for") || "",
  })

  try { broadcast(conferenceId, "registration_requests", { requestId: id }) } catch {}

  // Send credentials email automatically on approval. Failures never block the
  // approval — the outbox entry stays "queued" so the committee can retry/relay.
  let emailStatus: "sent" | "failed" | "not_configured" = "not_configured"
  if (isEmailConfigured()) {
    try {
      await sendCredentialEmail({
        to: user.email,
        name: user.name,
        loginEmail: user.email,
        password,
        delegateCode,
        committeeName: committee?.name || "",
        conferenceTitle: conference?.title || "Conference",
        conferenceSubtitle: conferenceSubtitle(conference),
      })
      emailStatus = "sent"
      await CredentialOutbox.updateOne(
        { conference: conferenceId, delegate: user._id },
        { $set: { status: "sent", sentAt: new Date() } }
      )
      logAudit({
        userId: auth.session.user.id,
        action: "credential_email_sent",
        resource: "credential_outbox",
        resourceId: id,
        details: `Credentials emailed to ${user.email}`,
        ip: req.headers.get("x-forwarded-for") || "",
      })
    } catch (err) {
      emailStatus = "failed"
      const msg = err instanceof Error ? err.message : String(err)
      logAudit({
        userId: auth.session.user.id,
        action: "credential_email_failed",
        resource: "credential_outbox",
        resourceId: id,
        details: `Email to ${user.email} failed: ${msg}`,
        ip: req.headers.get("x-forwarded-for") || "",
      })
    }
  }

  // Generated credentials returned once so the committee can relay them.
  return NextResponse.json({
    success: true,
    status: "approved",
    emailStatus,
    credentials: {
      email: user.email,
      password,
      delegateCode,
    },
  })
}