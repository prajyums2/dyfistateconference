import { NextResponse } from "next/server"
import { connectDB } from "@/lib/db/mongoose"
import { Conference } from "@/lib/db/models/Conference"
import { Committee } from "@/lib/db/models/Committee"
import { User } from "@/lib/db/models/User"
import { Registration } from "@/lib/db/models/Registration"
import { RegistrationRequest } from "@/lib/db/models/RegistrationRequest"
import { requireConferenceAdmin } from "@/lib/api-helpers"
import { rateLimit } from "@/lib/rate-limit"
import { logAudit } from "@/lib/audit"
import { broadcast } from "@/lib/sse"

export async function POST(req: Request) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    req.headers.get("x-real-ip") ||
    "unknown"

  // Honeypot: real users never see/send the `website` field; bots fill it.
  const body = await req.json().catch(() => ({}))
  if (body.website) {
    return NextResponse.json({ success: true }, { status: 201 })
  }

  if (!rateLimit(`register:${ip}`, 5, 10 * 60 * 1000)) {
    return NextResponse.json({ error: "Too many attempts. Please try again later." }, { status: 429 })
  }

  const { conferenceId, committeeId, name, email, phone, organization, designation } = body
  if (!conferenceId || !committeeId || !name?.trim() || !email?.trim() || !phone?.trim()) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    return NextResponse.json({ error: "Enter a valid email address" }, { status: 400 })
  }
  if (!/^[0-9]{10}$/.test(phone.trim().replace(/[^0-9]/g, "").slice(-10))) {
    return NextResponse.json({ error: "Enter a valid 10-digit phone number" }, { status: 400 })
  }

  await connectDB()

  const conference = await Conference.findById(conferenceId).lean()
  if (!conference) return NextResponse.json({ error: "Conference not found" }, { status: 404 })
  if (!conference.settings?.allowPublicRegistration) {
    return NextResponse.json({ error: "Public registration is closed for this conference" }, { status: 403 })
  }
  if (conference.status === "completed" || conference.status === "draft") {
    return NextResponse.json({ error: "Registration is not open for this conference" }, { status: 403 })
  }

  const committee = await Committee.findOne({ _id: committeeId, level: "district", isActive: true })
  if (!committee) return NextResponse.json({ error: "Choose a district committee from the list" }, { status: 400 })

  // Ensure the chosen committee is configured for this conference, and read its quota
  const config = conference.committeeConfigs?.find((c: any) =>
    c.committeeIds?.some((cid: any) => String(cid) === String(committee._id))
  )
  if (!config) {
    return NextResponse.json({ error: "This district committee is not part of the conference" }, { status: 400 })
  }

  // Quota check: already-registered + waiting/approved requests vs maxDelegates
  const max = config.maxDelegates ?? 25
  const approved = await Registration.countDocuments({ conference: conferenceId, committee: committee._id })
  const inFlight = await RegistrationRequest.countDocuments({
    conference: conferenceId,
    committee: committee._id,
    status: { $in: ["waiting", "approved"] },
  })
  if (approved + inFlight >= max) {
    return NextResponse.json({ error: "Quota full for this committee" }, { status: 409 })
  }

  // Email uniqueness: no existing user account, no existing request for this conference
  const existingUser = await User.findOne({ email: email.trim().toLowerCase() }).lean()
  if (existingUser) {
    return NextResponse.json({ error: "This email already has an account" }, { status: 409 })
  }
  const existingRequest = await RegistrationRequest.findOne({
    conference: conferenceId,
    email: email.trim().toLowerCase(),
    status: { $in: ["waiting", "approved"] },
  }).lean()
  if (existingRequest) {
    return NextResponse.json({ error: "An application for this email is already pending" }, { status: 409 })
  }

  const request = await RegistrationRequest.create({
    conference: conferenceId,
    committee: committee._id,
    name: name.trim(),
    email: email.trim().toLowerCase(),
    phone: phone.trim(),
    organization: organization?.trim() || undefined,
    designation: designation?.trim() || undefined,
    status: "waiting",
    ip,
  })

  // Live update for the Registration Committee dashboard.
  try {
    broadcast(conferenceId, "registration_requests", { requestId: request._id.toString() })
  } catch {}

  return NextResponse.json(
    { success: true, id: request._id.toString() },
    { status: 201 }
  )
}

export async function GET(req: Request) {
  const url = new URL(req.url)
  const conferenceId = url.searchParams.get("conferenceId")
  if (!conferenceId) {
    return NextResponse.json({ error: "conferenceId required" }, { status: 400 })
  }

  const auth = await requireConferenceAdmin(conferenceId)()
  if ("error" in auth) return auth.error

  await connectDB()

  const requests = await RegistrationRequest.find({ conference: conferenceId })
    .populate("committee", "name level")
    .populate("delegate", "name email delegateCode")
    .sort({ createdAt: 1 })
    .lean()

  const registrations = await Registration.find({ conference: conferenceId })
    .select("committee delegateCode status")
    .lean()

  return NextResponse.json({ requests, registrations })
}