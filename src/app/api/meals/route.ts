import { NextResponse } from "next/server"
import { connectDB } from "@/lib/db/mongoose"
import { MealSlot } from "@/lib/db/models/MealSlot"
import { AgendaItem } from "@/lib/db/models/AgendaItem"
import { requireRole, requireConferenceAdmin } from "@/lib/api-helpers"

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const conferenceId = searchParams.get("conferenceId")
  if (!conferenceId) return NextResponse.json({ error: "conferenceId required" }, { status: 400 })

  await connectDB()
  const meals = await MealSlot.find({ conference: conferenceId })
    .populate("committeeSlots.committees", "name level")
    .sort({ startTime: 1 })
    .lean()

  return NextResponse.json(meals)
}

export async function POST(req: Request) {
  const body = await req.json()
  const { conference, title, startTime, endTime, committeeSlots } = body

  if (!conference || !title || !startTime || !endTime) {
    return NextResponse.json({ error: "Missing fields" }, { status: 400 })
  }

  const auth = await requireConferenceAdmin(conference)()
  if ("error" in auth) return auth.error

  await connectDB()
  const meal = await MealSlot.create({
    conference, title, startTime: new Date(startTime), endTime: new Date(endTime),
    committeeSlots: committeeSlots || [],
  })

  return NextResponse.json(meal, { status: 201 })
}
