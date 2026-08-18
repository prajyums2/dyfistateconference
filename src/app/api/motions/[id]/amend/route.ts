import { NextResponse } from "next/server"
import { connectDB } from "@/lib/db/mongoose"
import { Motion } from "@/lib/db/models/Motion"
import { Registration } from "@/lib/db/models/Registration"
import { auth } from "@/lib/auth/auth"
import { logAudit } from "@/lib/audit"
import { broadcast } from "@/lib/sse"

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { id } = await params
  const { text, paragraphRef } = await req.json()
  if (!text || typeof text !== "string" || !text.trim()) {
    return NextResponse.json({ error: "Amendment text required" }, { status: 400 })
  }

  await connectDB()

  const motion = await Motion.findById(id)
  if (!motion) return NextResponse.json({ error: "Not found" }, { status: 404 })
  if (motion.status !== "amending") {
    return NextResponse.json({ error: "This motion is not open for amendments" }, { status: 409 })
  }

  const registration = await Registration.findOne({
    conference: motion.conference,
    delegate: session.user.id,
  }).populate("committee", "name").lean()

  if (!registration) {
    return NextResponse.json({ error: "Not registered for this conference" }, { status: 403 })
  }

  const committeeName =
    (registration as any).committee?.name || "Unknown Committee"

  motion.amendments.push({
    proposedBy: session.user.id as any,
    proposedByName: session.user.name || "Delegate",
    proposedByCommittee: committeeName,
    text: text.trim(),
    paragraphRef: paragraphRef?.trim() || undefined,
    status: "pending",
  })

  await motion.save()

  logAudit({
    userId: session.user.id,
    action: "amendment_raised",
    resource: "amendment",
    resourceId: String(motion._id),
    details: `Amendment raised for "${motion.title}" by ${session.user.name} (${committeeName})`,
    ip: req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "",
  })

  const updated = await Motion.findById(id)
    .populate("draftedBy", "name")
    .populate("amendments.proposedBy", "name")
    .lean()

  try { broadcast(String(motion.conference), "motions_update", { action: "amended", id }) } catch {}

  return NextResponse.json(updated, { status: 201 })
}
