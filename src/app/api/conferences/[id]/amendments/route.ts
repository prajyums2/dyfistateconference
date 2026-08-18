import { NextResponse } from "next/server"
import { connectDB } from "@/lib/db/mongoose"
import { Motion } from "@/lib/db/models/Motion"
import { requireRole, requireConferenceAdmin } from "@/lib/api-helpers"
import { auth } from "@/lib/auth/auth"

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  await connectDB()

  const url = new URL(_req.url)
  const motionId = url.searchParams.get("motionId")

  const filter: any = { conference: id }
  if (motionId) filter._id = motionId

  const motions = await Motion.find(filter)
    .populate("draftedBy", "name")
    .sort({ createdAt: -1 })
    .lean()

  const amendments: any[] = []
  const grouped: Record<string, any> = {}
  for (const m of motions) {
    const mid = String(m._id)
    grouped[mid] = { motion: { _id: m._id, title: m.title, status: m.status }, amendments: m.amendments || [] }
    for (const a of m.amendments || []) {
      amendments.push({
        _id: a._id,
        motion: { _id: m._id, title: m.title },
        proposedBy: a.proposedBy,
        proposedByName: a.proposedByName,
        proposedByCommittee: a.proposedByCommittee,
        text: a.text,
        status: a.status,
        resolvedAt: a.resolvedAt,
        createdAt: a.createdAt,
      })
    }
  }

  return NextResponse.json({ amendments, grouped })
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { id } = await params
  const { motionId, text } = await req.json()
  if (!motionId || !text) {
    return NextResponse.json({ error: "motionId and text required" }, { status: 400 })
  }

  await connectDB()

  const motion = await Motion.findById(motionId)
  if (!motion) return NextResponse.json({ error: "Motion not found" }, { status: 404 })
  if (motion.status !== "amending") return NextResponse.json({ error: "Motion is not open for amendments" }, { status: 400 })

  motion.amendments.push({
    proposedBy: session.user.id,
    proposedByName: session.user.name || "Anonymous",
    text,
    status: "pending",
  } as any)
  await motion.save()

  const added = motion.amendments[motion.amendments.length - 1]
  return NextResponse.json(added, { status: 201 })
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const authResult = await requireConferenceAdmin(id)()
  if ("error" in authResult) return authResult.error

  const { amendmentId, status, presidiumNote } = await req.json()

  await connectDB()

  const motion = await Motion.findOne({ "amendments._id": amendmentId })
  if (!motion) return NextResponse.json({ error: "Amendment not found" }, { status: 404 })

  const amend = motion.amendments.id(amendmentId)
  if (!amend) return NextResponse.json({ error: "Amendment not found" }, { status: 404 })

  amend.status = status === "rejected" ? "rejected" : "accepted"
  amend.resolvedAt = new Date()
  if (presidiumNote) (amend as any).presidiumNote = presidiumNote
  await motion.save()

  return NextResponse.json(amend)
}
