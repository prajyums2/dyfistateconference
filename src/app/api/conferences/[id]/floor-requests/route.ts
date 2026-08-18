import { NextResponse } from "next/server"
import { connectDB } from "@/lib/db/mongoose"
import { FloorRequest } from "@/lib/db/models/FloorRequest"
import { requireRole, requireConferenceAdmin } from "@/lib/api-helpers"
import { auth } from "@/lib/auth/auth"
import { broadcast } from "@/lib/sse"

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  await connectDB()
  const items = await FloorRequest.find({ conference: id }).sort({ order: 1 }).lean()
  return NextResponse.json(items)
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { id } = await params
  const { topic } = await req.json()

  await connectDB()

  const maxOrder = await FloorRequest.findOne({ conference: id }).sort({ order: -1 }).select("order").lean()

  const item = await FloorRequest.create({
    conference: id,
    delegate: session.user.id,
    delegateName: session.user.name,
    delegationName: (session.user as any).delegationName || "",
    topic: topic || "general",
    status: "waiting",
    order: (maxOrder?.order || 0) + 1,
  })

  broadcast(id, "floor_request_update", item.toObject())
  return NextResponse.json(item, { status: 201 })
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const authResult = await requireConferenceAdmin(id)()
  if ("error" in authResult) return authResult.error

  const { requestId, action } = await req.json()

  await connectDB()

  const item = await FloorRequest.findById(requestId)
  if (!item) return NextResponse.json({ error: "Not found" }, { status: 404 })

  switch (action) {
    case "approve":
      item.status = "speaking"
      item.speechStartedAt = new Date()
      break
    case "done":
      item.status = "done"
      item.speechEndedAt = new Date()
      if (item.speechStartedAt) {
        item.duration = Math.round((item.speechEndedAt.getTime() - item.speechStartedAt.getTime()) / 60000)
      }
      break
    case "cancel":
      item.status = "cancelled"
      break
    case "reorder":
      item.order = action.order
      break
    default:
      return NextResponse.json({ error: "Invalid action" }, { status: 400 })
  }

  await item.save()
  broadcast(id, "floor_request_update", item.toObject())
  return NextResponse.json(item)
}
