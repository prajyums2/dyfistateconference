import { NextResponse } from "next/server"
import { connectDB } from "@/lib/db/mongoose"
import { Motion } from "@/lib/db/models/Motion"
import { requireRole, requireConferenceAdmin } from "@/lib/api-helpers"
import { logAudit } from "@/lib/audit"
import { auth } from "@/lib/auth/auth"
import { broadcast } from "@/lib/sse"

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const conferenceId = searchParams.get("conferenceId")
  if (!conferenceId) return NextResponse.json({ error: "conferenceId required" }, { status: 400 })

  await connectDB()
  const motions = await Motion.find({ conference: conferenceId })
    .populate("draftedBy", "name")
    .populate("amendments.proposedBy", "name")
    .sort({ createdAt: -1 })
    .lean()

  const session = await auth()
  const isAdmin = session?.user?.role
    ? ["super_admin", "admin"].includes(session.user.role)
    : false

  if (!isAdmin) {
    for (const motion of motions as any[]) {
      motion.amendments = (motion.amendments || []).map((a: any) => ({
        _id: a._id,
        text: a.text,
        paragraphRef: a.paragraphRef,
        status: a.status,
        proposedByCommittee: a.proposedByCommittee || "Unknown Committee",
        createdAt: a.createdAt,
      }))
    }
  }

  return NextResponse.json(motions)
}

export async function POST(req: Request) {
  const { conference, title, description } = await req.json()
  if (!conference || !title || !description) {
    return NextResponse.json({ error: "Missing fields" }, { status: 400 })
  }

  const auth = await requireConferenceAdmin(conference)()
  if ("error" in auth) return auth.error

  await connectDB()

  const motion = await Motion.create({
    conference,
    title,
    description,
    draftedBy: auth.session.user.id,
    status: "drafted",
  })

  logAudit({
    userId: auth.session.user.id,
    action: "motion_created",
    resource: "motion",
    resourceId: String(motion._id),
    details: `Motion drafted: "${title}"`,
    ip: req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "",
  })

  try { broadcast(conference, "motions_update", { action: "created", id: String(motion._id) }) } catch {}

  return NextResponse.json(motion, { status: 201 })
}
