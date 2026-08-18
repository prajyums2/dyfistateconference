import { NextResponse } from "next/server"
import { connectDB } from "@/lib/db/mongoose"
import { Motion } from "@/lib/db/models/Motion"
import { requireRole, requireConferenceAdmin } from "@/lib/api-helpers"
import { broadcast } from "@/lib/sse"

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const existing = await Motion.findById(id).select("conference")
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const auth = await requireConferenceAdmin(String(existing.conference))()
  if ("error" in auth) return auth.error

  const body = await req.json()

  await connectDB()

  const motion = await Motion.findById(id)
  if (!motion) return NextResponse.json({ error: "Not found" }, { status: 404 })

  switch (body.action) {
    case "edit":
      if (!["drafted", "presented", "amending"].includes(motion.status)) {
        return NextResponse.json({ error: "Motions can only be edited before finalization" }, { status: 400 })
      }
      if (body.title !== undefined && typeof body.title === "string" && body.title.trim()) {
        motion.title = body.title.trim()
      }
      if (body.description !== undefined && typeof body.description === "string" && body.description.trim()) {
        motion.description = body.description.trim()
      }
      break

    case "present":
      motion.status = "presented"
      motion.presentedAt = new Date()
      break

    case "amend":
      motion.status = "amending"
      break

    case "add_amendment":
      motion.amendments.push({
        proposedBy: body.proposedBy,
        proposedByName: body.proposedByName,
        proposedByCommittee: body.proposedByCommittee,
        text: body.text,
        status: "pending",
      })
      break

    case "resolve_amendment":
      const amend = motion.amendments.id(body.amendmentId)
      if (!amend) return NextResponse.json({ error: "Amendment not found" }, { status: 404 })
      amend.status = body.resolution === "accept" ? "accepted" : "rejected"
      amend.resolvedAt = new Date()
      break

    case "finalize":
      motion.status = body.result === "pass" ? "passed" : "failed"
      motion.resolvedAt = new Date()
      motion.resultSummary = body.resultSummary || ""
      break

    default:
      return NextResponse.json({ error: "Invalid action" }, { status: 400 })
  }

  await motion.save()

  const updated = await Motion.findById(id)
    .populate("draftedBy", "name")
    .populate("amendments.proposedBy", "name")
    .lean()

  try { broadcast(String(existing.conference), "motions_update", { action: body.action, id }) } catch {}

  return NextResponse.json(updated)
}
