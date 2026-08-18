import { NextResponse } from "next/server"
import { connectDB } from "@/lib/db/mongoose"
import { Conference } from "@/lib/db/models/Conference"
import { Delegation } from "@/lib/db/models/Delegation"
import { Committee } from "@/lib/db/models/Committee"
import { requireRole, requireConferenceAdmin } from "@/lib/api-helpers"
import { logAudit } from "@/lib/audit"
import crypto from "crypto"

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  await connectDB()

  const delegations = await Delegation.find({ conference: id })
    .populate("committee", "name level")
    .sort({ createdAt: -1 })
    .lean()

  return NextResponse.json(delegations)
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const auth = await requireConferenceAdmin(id)()
  if ("error" in auth) return auth.error

  const { committeeId, name, quota, members } = await req.json()
  if (!committeeId || !name) {
    return NextResponse.json({ error: "committeeId and name required" }, { status: 400 })
  }

  await connectDB()

  const conference = await Conference.findById(id)
  if (!conference) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const token = crypto.randomBytes(12).toString("hex")
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)

  const delegation = await Delegation.create({
    conference: id,
    committee: committeeId,
    name,
    quota: quota || 10,
    checkInToken: token,
    checkInTokenExpiresAt: expiresAt,
    checkInTokenVersion: 1,
    members: members || [],
  })

  logAudit({
    userId: auth.session.user.id,
    action: "delegation_created",
    resource: "delegation",
    resourceId: String(delegation._id),
    details: `${name} delegation created with ${(members || []).length} members (quota: ${quota || 10})`,
    ip: req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "",
  })

  const populated = await Delegation.findById(delegation._id)
    .populate("committee", "name level")
    .lean()

  return NextResponse.json(populated, { status: 201 })
}
