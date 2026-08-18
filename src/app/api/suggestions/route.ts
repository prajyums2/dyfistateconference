import { NextResponse } from "next/server"
import { connectDB } from "@/lib/db/mongoose"
import { Suggestion } from "@/lib/db/models/Suggestion"
import { Motion } from "@/lib/db/models/Motion"
import { requireRole, requireConferenceAdmin } from "@/lib/api-helpers"

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const motionId = searchParams.get("motionId")

  const query: Record<string, unknown> = {}
  if (motionId) query.motion = motionId

  await connectDB()
  if (motionId) {
    const motion = await Motion.findById(motionId).select("conference").lean()
    if (!motion) return NextResponse.json({ error: "Not found" }, { status: 404 })
    const auth = await requireConferenceAdmin(String(motion.conference))()
    if ("error" in auth) return auth.error
  } else {
    const auth = await requireRole(["super_admin"])()
    if ("error" in auth) return auth.error
  }

  const suggestions = await Suggestion.find(query)
    .populate("submittedBy", "name")
    .populate("motion", "title")
    .sort({ createdAt: -1 })
    .lean()

  return NextResponse.json(suggestions)
}

export async function POST(req: Request) {
  const auth = await requireRole("delegate")()
  if ("error" in auth) return auth.error

  const { motionId, content } = await req.json()
  if (!motionId || !content) return NextResponse.json({ error: "Missing fields" }, { status: 400 })

  await connectDB()
  const motion = await Motion.findById(motionId)
  if (!motion) return NextResponse.json({ error: "Motion not found" }, { status: 404 })

  const suggestion = await Suggestion.create({
    motion: motionId,
    conference: motion.conference,
    submittedBy: auth.session.user.id,
    encryptedContent: content,
    status: "private",
  })

  return NextResponse.json(suggestion, { status: 201 })
}

export async function PUT(req: Request) {
  const { suggestionId, status, publicContent } = await req.json()
  await connectDB()

  const current = await Suggestion.findById(suggestionId).select("conference").lean()
  if (!current) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const auth = await requireConferenceAdmin(String(current.conference))()
  if ("error" in auth) return auth.error

  const update: Record<string, unknown> = { status }
  if (status === "approved") {
    update.publicContent = publicContent || ""
    update.approvedAt = new Date()
  }

  const suggestion = await Suggestion.findByIdAndUpdate(suggestionId, update, { new: true }).lean()
  if (!suggestion) return NextResponse.json({ error: "Not found" }, { status: 404 })
  return NextResponse.json(suggestion)
}
