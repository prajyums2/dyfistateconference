import { NextResponse } from "next/server"
import { connectDB } from "@/lib/db/mongoose"
import { Delegation } from "@/lib/db/models/Delegation"
import { requireRole, requireConferenceAdmin } from "@/lib/api-helpers"

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string; delegId: string }> }
) {
  const { id, delegId } = await params
  const auth = await requireConferenceAdmin(id)()
  if ("error" in auth) return auth.error

  const body = await req.json()

  await connectDB()

  const delegation = await Delegation.findById(delegId)
  if (!delegation) return NextResponse.json({ error: "Not found" }, { status: 404 })

  if (body.members) delegation.members = body.members
  if (body.quota) delegation.quota = body.quota
  if (body.name) delegation.name = body.name

  await delegation.save()

  const updated = await Delegation.findById(delegId)
    .populate("committee", "name level")
    .lean()

  return NextResponse.json(updated)
}
