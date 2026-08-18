import { NextResponse } from "next/server"
import { connectDB } from "@/lib/db/mongoose"
import { Committee } from "@/lib/db/models/Committee"
import { requireRole } from "@/lib/api-helpers"

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  await connectDB()
  const committee = await Committee.findById(id).lean()
  if (!committee) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }
  return NextResponse.json(committee)
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole("super_admin")()
  if ("error" in auth) return auth.error

  const { id } = await params
  const body = await req.json()
  await connectDB()

  const { name, level, parent, isActive } = body
  const update: Record<string, unknown> = {}
  if (name !== undefined) update.name = name
  if (level !== undefined) update.level = level
  if (isActive !== undefined) update.isActive = isActive

  if (parent !== undefined) {
    const oldCommittee = await Committee.findById(id)
    if (oldCommittee?.parent?.toString() !== parent) {
      if (oldCommittee?.parent) {
        await Committee.findByIdAndUpdate(oldCommittee.parent, { $pull: { children: id } })
      }
      update.parent = parent || null
      if (parent) {
        await Committee.findByIdAndUpdate(parent, { $push: { children: id } })
      }
    }
  }

  const committee = await Committee.findByIdAndUpdate(id, update, { new: true }).lean()
  if (!committee) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }
  return NextResponse.json(committee)
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole("super_admin")()
  if ("error" in auth) return auth.error

  const { id } = await params
  await connectDB()

  const committee = await Committee.findById(id)
  if (!committee) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }

  if (committee.parent) {
    await Committee.findByIdAndUpdate(committee.parent, { $pull: { children: id } })
  }

  await Committee.updateMany({ parent: id }, { parent: null, $pull: { children: id } })

  await Committee.findByIdAndDelete(id)
  return NextResponse.json({ success: true })
}
