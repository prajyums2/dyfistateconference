import { NextResponse } from "next/server"
import { connectDB } from "@/lib/db/mongoose"
import { Conference } from "@/lib/db/models/Conference"
import { Registration } from "@/lib/db/models/Registration"
import { User } from "@/lib/db/models/User"
import { Committee } from "@/lib/db/models/Committee"
import { CredentialOutbox } from "@/lib/db/models/CredentialOutbox"
import { requireRole, requireConferenceAdmin } from "@/lib/api-helpers"
import { logAudit } from "@/lib/audit"
import bcrypt from "bcryptjs"

function generatePassword(len = 8) {
  const chars = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789"
  let out = ""
  for (let i = 0; i < len; i++) out += chars[Math.floor(Math.random() * chars.length)]
  return out
}

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const auth = await requireConferenceAdmin(id)()
  if ("error" in auth) return auth.error
  await connectDB()

  const conference = await Conference.findById(id).select("title").lean()
  if (!conference) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const registrations = await Registration.find({ conference: id })
    .populate("delegate", "name email")
    .populate("committee", "name")
    .lean()

  let generated = 0
  let updated = 0

  for (const reg of registrations as any[]) {
    const del = reg.delegate
    if (!del?.email) continue

    const password = generatePassword()
    const hashed = await bcrypt.hash(password, 12)
    await User.updateOne({ _id: del._id }, { $set: { password: hashed } })

    await CredentialOutbox.updateOne(
      { conference: id, delegate: del._id },
      {
        $set: {
          email: del.email,
          name: del.name,
          committeeName: reg.committee?.name || "",
          password,
          status: "queued",
          generatedAt: new Date(),
        },
        $setOnInsert: { createdAt: new Date() },
      },
      { upsert: true }
    )
    generated++
  }

  logAudit({
    userId: auth.session.user.id,
    action: "credentials_generated",
    resource: "conference",
    resourceId: id,
    details: `Generated login credentials for ${generated} delegates of "${conference.title}"`,
    ip: _req.headers.get("x-forwarded-for") || _req.headers.get("x-real-ip") || "",
  })

  return NextResponse.json({ generated, updated })
}

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const auth = await requireConferenceAdmin(id)()
  if ("error" in auth) return auth.error
  await connectDB()

  const entries = await CredentialOutbox.find({ conference: id })
    .sort({ name: 1 })
    .lean()

  const conference = await Conference.findById(id).select("title").lean()

  return NextResponse.json({
    conference,
    total: entries.length,
    queued: entries.filter((e) => e.status === "queued").length,
    entries,
  })
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const auth = await requireConferenceAdmin(id)()
  if ("error" in auth) return auth.error
  const { entryId } = await req.json()
  if (!entryId) return NextResponse.json({ error: "entryId required" }, { status: 400 })

  await connectDB()

  await CredentialOutbox.updateOne(
    { _id: entryId, conference: id },
    { $set: { status: "sent", sentAt: new Date() } }
  )

  return NextResponse.json({ success: true })
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const auth = await requireConferenceAdmin(id)()
  if ("error" in auth) return auth.error
  await connectDB()

  await CredentialOutbox.deleteMany({ conference: id })
  return NextResponse.json({ success: true })
}
