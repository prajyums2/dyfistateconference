import { NextResponse } from "next/server"
import { connectDB } from "@/lib/db/mongoose"
import { Conference } from "@/lib/db/models/Conference"
import { User } from "@/lib/db/models/User"
import { requireRole } from "@/lib/api-helpers"

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  await connectDB()
  const conference = await Conference.findById(id).populate("admins", "name email role").lean()
  if (!conference) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }
  return NextResponse.json(conference.admins || [])
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole("super_admin")()
  if ("error" in auth) return auth.error

  const { id } = await params
  const { adminIds } = await req.json()
  await connectDB()

  const conference = await Conference.findById(id)
  if (!conference) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }

  if (adminIds && adminIds.length > 0) {
    const users = await User.find({ _id: { $in: adminIds }, role: { $in: ["admin", "super_admin"] } })
    const validIds = users.map((u) => u._id.toString())
    conference.admins = validIds.map((id) => id as any)
  } else {
    conference.admins = []
  }

  await conference.save()
  return NextResponse.json(conference.admins)
}
