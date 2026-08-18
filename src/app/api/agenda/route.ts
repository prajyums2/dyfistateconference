import { NextResponse } from "next/server"
import { connectDB } from "@/lib/db/mongoose"
import { AgendaItem } from "@/lib/db/models/AgendaItem"
import { requireRole, requireConferenceAdmin } from "@/lib/api-helpers"
import { broadcast } from "@/lib/sse"

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const conferenceId = searchParams.get("conferenceId")
  if (!conferenceId) return NextResponse.json({ error: "conferenceId required" }, { status: 400 })

  await connectDB()
  const items = await AgendaItem.find({ conference: conferenceId }).sort({ day: 1, order: 1 }).lean()
  return NextResponse.json(items)
}

export async function POST(req: Request) {
  const body = await req.json()
  const { conference, type, title, description, startTime, endTime, speaker, location, day, track, order } = body

  if (!conference || !type || !title || !startTime || !endTime) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
  }

  const auth = await requireConferenceAdmin(conference)()
  if ("error" in auth) return auth.error

  await connectDB()
  const item = await AgendaItem.create({
    conference, type, title, description, startTime: new Date(startTime), endTime: new Date(endTime),
    speaker, location, day: day || 1, track, order: order || 0,
  })

  try { broadcast(conference, "agenda_update", { action: "create", id: String(item._id) }) } catch {}

  return NextResponse.json(item, { status: 201 })
}
