import { NextResponse } from "next/server"
import { connectDB } from "@/lib/db/mongoose"
import { Speech } from "@/lib/db/models/Speech"
import { requireRole, requireConferenceAdmin } from "@/lib/api-helpers"

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  await connectDB()

  const speeches = await Speech.find({ conference: id })
    .sort({ order: 1 })
    .lean()

  return NextResponse.json(speeches)
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const auth = await requireConferenceAdmin(id)()
  if ("error" in auth) return auth.error

  const { delegationId, delegateId, delegateName, delegationName, topic } = await req.json()

  await connectDB()

  const count = await Speech.countDocuments({ conference: id })
  const speech = await Speech.create({
    conference: id,
    delegation: delegationId,
    delegate: delegateId,
    delegateName,
    delegationName,
    topic: topic || "general",
    order: count + 1,
  })

  return NextResponse.json(speech, { status: 201 })
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const auth = await requireConferenceAdmin(id)()
  if ("error" in auth) return auth.error

  const url = new URL(_req.url)
  const speechId = url.searchParams.get("speechId")
  if (!speechId) return NextResponse.json({ error: "speechId required" }, { status: 400 })

  await connectDB()
  await Speech.findByIdAndDelete(speechId)

  return NextResponse.json({ success: true })
}
