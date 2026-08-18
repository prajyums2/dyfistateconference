import { NextResponse } from "next/server"
import { connectDB } from "@/lib/db/mongoose"
import { Conference } from "@/lib/db/models/Conference"
import { Registration } from "@/lib/db/models/Registration"
import { RegistrationRequest } from "@/lib/db/models/RegistrationRequest"
import { User } from "@/lib/db/models/User"
import { DelegateCredential } from "@/lib/db/models/DelegateCredential"
import { Committee } from "@/lib/db/models/Committee"
import { requireConferenceAdmin } from "@/lib/api-helpers"
import { logAudit } from "@/lib/audit"
import { broadcast } from "@/lib/sse"
import type { Session } from "next-auth"
import crypto from "crypto"

type GuardResult =
  | { ok: true; registration: any; session: Session }
  | { ok: false; error: NextResponse }

async function guardForRegistration(registrationId: string): Promise<GuardResult> {
  await connectDB()
  const registration = await Registration.findById(registrationId).lean()
  if (!registration) return { ok: false, error: NextResponse.json({ error: "Registration not found" }, { status: 404 }) }
  const auth = await requireConferenceAdmin(String(registration.conference))()
  if ("error" in auth) return { ok: false, error: auth.error as NextResponse }
  return { ok: true, registration, session: auth.session }
}

export async function POST(req: Request) {
  const { conferenceId, delegateId, committeeId } = await req.json()
  if (!conferenceId || !delegateId || !committeeId) {
    return NextResponse.json({ error: "Missing fields" }, { status: 400 })
  }

  const auth = await requireConferenceAdmin(conferenceId)()
  if ("error" in auth) return auth.error

  await connectDB()

  const existing = await Registration.findOne({ conference: conferenceId, delegate: delegateId })
  if (existing) return NextResponse.json({ error: "Already registered" }, { status: 409 })

  const committee = await Committee.findById(committeeId)
  if (!committee) return NextResponse.json({ error: "Committee not found" }, { status: 404 })

  const conference = await Conference.findById(conferenceId)
  if (!conference) return NextResponse.json({ error: "Conference not found" }, { status: 404 })

  const config = conference.committeeConfigs?.find((c: any) => c.level === committee.level)
  if (config) {
    const count = await Registration.countDocuments({ conference: conferenceId, committee: committeeId })
    if (count >= config.maxDelegates) {
      return NextResponse.json({ error: "Quota full for this committee" }, { status: 400 })
    }
  }

  const qrCode = crypto.randomBytes(16).toString("hex")
  const registration = await Registration.create({ conference: conferenceId, delegate: delegateId, committee: committeeId, qrCode, status: "approved" })
  try { broadcast(conferenceId, "registration_requests", { requestId: registration._id.toString() }) } catch {}
  return NextResponse.json(registration, { status: 201 })
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const guarded = await guardForRegistration(id)
  if (!guarded.ok) return guarded.error
  const { registration, session } = guarded

  const body = await req.json()
  await connectDB()

  const update: Record<string, unknown> = {}

  // Registration-level fields
  if (body.committeeId && body.committeeId !== String(registration.committee)) {
    const committee = await Committee.findById(body.committeeId)
    if (!committee) return NextResponse.json({ error: "Committee not found" }, { status: 404 })
    const config = await Conference.findById(registration.conference).select("committeeConfigs").lean()
    const cfg = (config?.committeeConfigs || []).find((c: any) => c.level === committee.level)
    if (cfg) {
      const count = await Registration.countDocuments({
        conference: registration.conference,
        committee: body.committeeId,
        _id: { $ne: id },
      })
      if (count >= cfg.maxDelegates) {
        return NextResponse.json({ error: "Quota full for this committee" }, { status: 400 })
      }
    }
    update.committee = body.committeeId
  }

  if (body.status && ["pending", "approved", "checked_in"].includes(body.status)) {
    update.status = body.status
    if (body.status === "checked_in") update.checkedInAt = new Date()
    if (body.status === "pending") update.checkedInAt = null
  }

  // Delegate user-level fields
  const userField: Record<string, unknown> = {}
  if (body.name !== undefined) userField.name = body.name.trim()
  if (body.phone !== undefined) userField.phone = body.phone.trim()
  if (body.organization !== undefined) userField.organization = body.organization.trim()
  if (body.designation !== undefined) userField.designation = body.designation.trim()
  if (body.email !== undefined) {
    const email = body.email.trim().toLowerCase()
    const conflict = await User.findOne({ email, _id: { $ne: registration.delegate } })
    if (conflict) return NextResponse.json({ error: "Another user with this email already exists" }, { status: 409 })
    userField.email = email
  }

  let delegateId = registration.delegate
  if (Object.keys(userField).length > 0) {
    const updatedUser = await User.findByIdAndUpdate(delegateId, userField, { new: true }).lean()
    if (!updatedUser) return NextResponse.json({ error: "Delegate user not found" }, { status: 404 })
    delegateId = updatedUser._id
  }

  let updated
  if (Object.keys(update).length > 0) {
    updated = await Registration.findByIdAndUpdate(id, update, { new: true }).lean()
  } else {
    updated = registration
  }

  await logAudit({
    userId: session.user.id,
    action: "delegate.updated",
    resource: "registration",
    resourceId: id,
    details: `Delegate details updated`,
    ip: req.headers.get("x-forwarded-for") || undefined,
  })

  try {
    broadcast(String(registration.conference), "registration_requests", { requestId: id })
  } catch {}

  return NextResponse.json({
    ...updated,
    delegate: await User.findById(delegateId).select("name email phone organization designation delegateCode").lean(),
  })
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const guarded = await guardForRegistration(id)
  if (!guarded.ok) return guarded.error
  const { registration, session } = guarded

  if (registration.status === "checked_in") {
    return NextResponse.json({ error: "Cannot remove a delegate who has already checked in" }, { status: 409 })
  }

  await connectDB()

  await RegistrationRequest.updateOne({ delegate: registration.delegate, conference: registration.conference }, { $set: { delegate: null } })
  await DelegateCredential.deleteOne({ delegate: registration.delegate, conference: registration.conference })
  await Registration.deleteOne({ _id: id })

  // If the user has no other registrations, remove the user account too.
  const other = await Registration.countDocuments({ delegate: registration.delegate })
  if (other === 0) {
    await User.deleteOne({ _id: registration.delegate, role: "delegate" })
  }

  await logAudit({
    userId: session.user.id,
    action: "delegate.deleted",
    resource: "registration",
    resourceId: id,
    details: `Delegate removed (${registration.delegate})`,
    ip: req.headers.get("x-forwarded-for") || undefined,
  })

  try {
    broadcast(String(registration.conference), "registration_requests", { requestId: id })
  } catch {}

  return NextResponse.json({ success: true })
}