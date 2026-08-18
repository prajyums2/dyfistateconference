import { NextResponse } from "next/server"
import { connectDB } from "@/lib/db/mongoose"
import { AgendaItem } from "@/lib/db/models/AgendaItem"
import { requireRole, requireConferenceAdmin } from "@/lib/api-helpers"
import { broadcast } from "@/lib/sse"

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const found = await AgendaItem.findById(id).select("conference").lean()
  if (!found) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const auth = await requireConferenceAdmin(String(found.conference))()
  if ("error" in auth) return auth.error

  const body = await req.json()
  const update: Record<string, unknown> = {}
  const allowed = ["type", "title", "description", "startTime", "endTime", "actualStartTime", "actualEndTime", "speaker", "location", "day", "track", "order", "isActive"]

  for (const key of allowed) {
    if (body[key] !== undefined) {
      if (key === "startTime" || key === "endTime" || key === "actualStartTime" || key === "actualEndTime") {
        update[key] = body[key] === null ? null : new Date(body[key])
      } else {
        update[key] = body[key]
      }
    }
  }

  await connectDB()
  const item = await AgendaItem.findByIdAndUpdate(id, update, { new: true }).lean()
  if (!item) return NextResponse.json({ error: "Not found" }, { status: 404 })
  try { broadcast(String(found.conference), "agenda_update", { action: "update", id }) } catch {}
  return NextResponse.json(item)
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const item = await AgendaItem.findById(id).select("conference").lean()
  if (!item) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const auth = await requireConferenceAdmin(String(item.conference))()
  if ("error" in auth) return auth.error

  await connectDB()
  await AgendaItem.findByIdAndDelete(id)
  try { broadcast(String(item.conference), "agenda_update", { action: "delete", id }) } catch {}
  return NextResponse.json({ success: true })
}
