import { NextResponse } from "next/server"
import { connectDB } from "@/lib/db/mongoose"
import { ConferenceCommittee } from "@/lib/db/models/ConferenceCommittee"
import { Conference } from "@/lib/db/models/Conference"
import { requireConferenceAdmin } from "@/lib/api-helpers"
import { logAudit } from "@/lib/audit"
import bcrypt from "bcryptjs"

const COMMITTEE_TYPES = [
  { type: "presidium", label: "Presidium" },
  { type: "upper", label: "Upper Committee" },
  { type: "credential", label: "Credential Committee" },
  { type: "prameyam", label: "Prameyam Committee" },
  { type: "minutes", label: "Minutes Committee" },
]

function generatePassword(len = 10) {
  const chars = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789"
  let out = ""
  for (let i = 0; i < len; i++) out += chars[Math.floor(Math.random() * chars.length)]
  return out
}

// Generate (or regenerate) shared login credentials for a committee.
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const auth = await requireConferenceAdmin(id)()
  if ("error" in auth) return auth.error

  const { type, regenerate } = await req.json()
  const typeInfo = COMMITTEE_TYPES.find((t) => t.type === type)
  if (!typeInfo) {
    return NextResponse.json({ error: "Invalid committee type" }, { status: 400 })
  }

  await connectDB()

  const conference = await Conference.findById(id).select("slug").lean()
  if (!conference) return NextResponse.json({ error: "Conference not found" }, { status: 404 })

  const committee = await ConferenceCommittee.findOne({ conference: id, type })
  if (!committee) {
    return NextResponse.json({ error: "Committee not formed yet" }, { status: 400 })
  }

  if (!committee.loginEnabled) {
    committee.loginEnabled = true
  }
  if (!committee.loginEmail) {
    committee.loginEmail = `${type}.${conference.slug}@dyfi.org`
  }
  const password = generatePassword()
  committee.loginPasswordHash = await bcrypt.hash(password, 12)
  await committee.save()

  logAudit({
    userId: auth.session.user.id,
    action: regenerate ? "committee_login_regenerated" : "committee_login_generated",
    resource: "conference_committee",
    resourceId: String(committee._id),
    details: `${typeInfo.label} shared login ${regenerate ? "regenerated" : "generated"}`,
    ip: req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "",
  })

  return NextResponse.json({
    type,
    label: typeInfo.label,
    email: committee.loginEmail,
    password,
    loginEnabled: true,
  })
}

// Disable the shared login for a committee.
export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const auth = await requireConferenceAdmin(id)()
  if ("error" in auth) return auth.error

  const { type } = await req.json()

  await connectDB()

  await ConferenceCommittee.findOneAndUpdate(
    { conference: id, type },
    { loginEnabled: false }
  )

  return NextResponse.json({ success: true })
}
