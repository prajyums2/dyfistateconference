import { NextResponse } from "next/server"
import { connectDB } from "@/lib/db/mongoose"
import { Notice } from "@/lib/db/models/Notice"
import { requireSuperAdmin } from "@/lib/api-helpers"
import { Conference } from "@/lib/db/models/Conference"
import { logAudit } from "@/lib/audit"
import { broadcast } from "@/lib/sse"

export const dynamic = "force-dynamic"

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  await connectDB()
  const notices = await Notice.find({ conference: id })
    .sort({ pinned: -1, createdAt: -1 })
    .select("title body important pinned createdAt")
    .lean()
  return NextResponse.json(notices)
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireSuperAdmin()()
  if ("error" in auth) return auth.error

  const { id } = await params
  const body = await req.json()
  const title = String(body.title || "").trim()
  const noticeBody = String(body.body || "").trim()

  if (!title || !noticeBody) {
    return NextResponse.json({ error: "Title and body are required" }, { status: 400 })
  }

  await connectDB()
  const conference = await Conference.findById(id).lean()
  if (!conference) {
    return NextResponse.json({ error: "Conference not found" }, { status: 404 })
  }

  const notice = await Notice.create({
    conference: id,
    title,
    body: noticeBody,
    important: !!body.important,
    pinned: !!body.pinned,
    createdBy: auth.session.user.id,
  })

  await logAudit({
    userId: auth.session.user.id,
    action: "notice.create",
    resource: "Notice",
    resourceId: String(notice._id),
    details: `Created notice "${title}" for conference ${id}`,
  })

  try { broadcast(id, "notices_update", { action: "created", id: String(notice._id) }) } catch {}

  return NextResponse.json(notice, { status: 201 })
}