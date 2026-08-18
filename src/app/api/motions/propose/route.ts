import { NextResponse } from "next/server"
import { connectDB } from "@/lib/db/mongoose"
import { Motion } from "@/lib/db/models/Motion"
import { Registration } from "@/lib/db/models/Registration"
import { auth } from "@/lib/auth/auth"
import { logAudit } from "@/lib/audit"
import { broadcast } from "@/lib/sse"

export async function POST(req: Request) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { conference, title, description } = await req.json()
  if (!conference || !title || typeof title !== "string" || !title.trim() || !description || typeof description !== "string" || !description.trim()) {
    return NextResponse.json({ error: "conference, title and description are required" }, { status: 400 })
  }

  await connectDB()

  const registration = await Registration.findOne({
    conference,
    delegate: session.user.id,
  }).populate("committee", "name").lean()

  if (!registration) {
    return NextResponse.json({ error: "You are not registered for this conference" }, { status: 403 })
  }

  const committeeName =
    (registration as any).committee?.name || "Unknown Committee"

  const motion = await Motion.create({
    conference,
    title: title.trim(),
    description: description.trim(),
    draftedBy: session.user.id,
    status: "drafted",
  })

  logAudit({
    userId: session.user.id,
    action: "motion_proposed_by_delegate",
    resource: "motion",
    resourceId: String(motion._id),
    details: `Motion proposed by ${session.user.name} (${committeeName}): "${title.trim()}"`,
    ip: req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "",
  })

  try { broadcast(conference, "motions_update", { action: "proposed", id: String(motion._id) }) } catch {}

  return NextResponse.json(motion, { status: 201 })
}
