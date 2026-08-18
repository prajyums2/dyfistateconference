import { NextResponse } from "next/server"
import { connectDB } from "@/lib/db/mongoose"
import { Registration } from "@/lib/db/models/Registration"
import { User } from "@/lib/db/models/User"
import { Conference } from "@/lib/db/models/Conference"
import { Committee } from "@/lib/db/models/Committee"
import { requireRole, requireConferenceAdmin } from "@/lib/api-helpers"
import { logAudit } from "@/lib/audit"
import bcrypt from "bcryptjs"
import crypto from "crypto"

export async function POST(req: Request) {
  const { conferenceId, committeeId, name, email, phone, organization } = await req.json()
  if (!conferenceId || !committeeId || !name || !email) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
  }

  const auth = await requireConferenceAdmin(conferenceId)()
  if ("error" in auth) return auth.error

  await connectDB()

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

  const defaultPassword = "dyfi@123"
  const hashedPassword = bcrypt.hashSync(defaultPassword, 12)

  let user = await User.findOne({ email: email.toLowerCase() })
  if (user) {
    return NextResponse.json({ error: "A user with this email already exists" }, { status: 409 })
  }

  user = await User.create({
    email: email.toLowerCase(),
    password: hashedPassword,
    name,
    role: "delegate",
    phone,
    organization,
  })

  const existing = await Registration.findOne({ conference: conferenceId, delegate: user._id })
  if (existing) return NextResponse.json({ error: "Already registered" }, { status: 409 })

  const qrCode = crypto.randomBytes(16).toString("hex")
  const registration = await Registration.create({
    conference: conferenceId,
    delegate: user._id,
    committee: committeeId,
    qrCode,
    status: "approved",
  })

  await logAudit({
    userId: auth.session.user.id,
    action: "delegate.registered",
    resource: "registration",
    resourceId: registration._id.toString(),
    details: `${name} (${email}) registered to ${committee.name}`,
    ip: req.headers.get("x-forwarded-for") || undefined,
  })

  return NextResponse.json({ ...registration.toObject(), user: { _id: user._id, email: user.email } }, { status: 201 })
}

export async function GET(req: Request) {
  const url = new URL(req.url)
  const myParam = url.searchParams.get("my")

  // Delegate looking up their own registrations
  if (myParam === "true") {
    const auth = await requireRole(["super_admin", "admin", "delegate"])()
    if ("error" in auth) return auth.error

    await connectDB()
    const registrations = await Registration.find({ delegate: auth.session.user.id })
      .populate("conference", "title venue slug status")
      .populate("committee", "name level")
      .sort({ createdAt: -1 })
      .lean()
    return NextResponse.json(registrations)
  }

  // Admin looking up registrations for a conference
  const adminAuth = await requireRole(["super_admin", "admin"])()
  if ("error" in adminAuth) return adminAuth.error

  const conferenceId = url.searchParams.get("conferenceId")
  if (!conferenceId) {
    return NextResponse.json({ error: "conferenceId required" }, { status: 400 })
  }

  const confAuth = await requireConferenceAdmin(conferenceId)()
  if ("error" in confAuth) return confAuth.error

  await connectDB()

  const registrations = await Registration.find({ conference: conferenceId })
    .populate("delegate", "name email phone organization")
    .populate("committee", "name level")
    .sort({ createdAt: -1 })
    .lean()

  return NextResponse.json(registrations)
}
