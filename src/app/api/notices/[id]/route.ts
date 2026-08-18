import { NextResponse } from "next/server"
import { connectDB } from "@/lib/db/mongoose"
import { Notice } from "@/lib/db/models/Notice"
import { requireSuperAdmin } from "@/lib/api-helpers"
import { logAudit } from "@/lib/audit"
import { broadcast } from "@/lib/sse"

export const dynamic = "force-dynamic"

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireSuperAdmin()()
  if ("error" in auth) return auth.error

  const { id } = await params
  const body = await req.json()
  await connectDB()

  const existing = await Notice.findById(id).lean()
  if (!existing) {
    return NextResponse.json({ error: "Notice not found" }, { status: 404 })
  }

  const update: Record<string, unknown> = {}
  if (body.title !== undefined) update.title = String(body.title).trim()
  if (body.body !== undefined) update.body = String(body.body).trim()
  if (body.important !== undefined) update.important = !!body.important
  if (body.pinned !== undefined) update.pinned = !!body.pinned

  if (!update.title || !update.body) {
    return NextResponse.json({ error: "Title and body are required" }, { status: 400 })
  }

  const notice = await Notice.findByIdAndUpdate(id, update, { new: true }).lean()

  await logAudit({
    userId: auth.session.user.id,
    action: "notice.update",
    resource: "Notice",
    resourceId: id,
    details: `Updated notice for conference ${existing.conference}`,
  })

  try { broadcast(String(existing.conference), "notices_update", { action: "updated", id }) } catch {}

  return NextResponse.json(notice)
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireSuperAdmin()()
  if ("error" in auth) return auth.error

  const { id } = await params
  await connectDB()

  const existing = await Notice.findByIdAndDelete(id).lean()
  if (!existing) {
    return NextResponse.json({ error: "Notice not found" }, { status: 404 })
  }

  await logAudit({
    userId: auth.session.user.id,
    action: "notice.delete",
    resource: "Notice",
    resourceId: id,
    details: `Deleted notice for conference ${existing.conference}`,
  })

  try { broadcast(String(existing.conference), "notices_update", { action: "deleted", id }) } catch {}

  return NextResponse.json({ success: true })
}