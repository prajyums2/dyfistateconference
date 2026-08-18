import { NextResponse } from "next/server"
import { connectDB } from "@/lib/db/mongoose"
import { MinuteEntry } from "@/lib/db/models/MinuteEntry"
import { requireRole, requireConferenceAdmin } from "@/lib/api-helpers"

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  await connectDB()

  const entries = await MinuteEntry.find({ conference: id })
    .populate("recordedBy", "name")
    .sort({ timestamp: -1 })
    .lean()

  return NextResponse.json(entries)
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const auth = await requireConferenceAdmin(id)()
  if ("error" in auth) return auth.error

  const { stage, content } = await req.json()

  await connectDB()

  const entry = await MinuteEntry.create({
    conference: id,
    recordedBy: auth.session.user.id,
    stage,
    content,
  })

  const populated = await MinuteEntry.findById(entry._id)
    .populate("recordedBy", "name")
    .lean()

  return NextResponse.json(populated, { status: 201 })
}
