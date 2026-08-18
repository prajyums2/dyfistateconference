import { NextResponse } from "next/server"
import { connectDB } from "@/lib/db/mongoose"
import { User } from "@/lib/db/models/User"
import { Delegation } from "@/lib/db/models/Delegation"
import { Registration } from "@/lib/db/models/Registration"
import { requireRole, requireConferenceAdmin } from "@/lib/api-helpers"
import crypto from "crypto"

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const authResult = await requireConferenceAdmin(id)()
  if ("error" in authResult) return authResult.error

  await connectDB()

  // Get all registered delegates
  const registrations = await Registration.find({ conference: id })
    .populate("delegate", "_id name")
    .lean()

  let count = 0
  for (const reg of registrations as any[]) {
    if (reg.delegate?._id && !reg.delegate.digitalIdToken) {
      const token = crypto.randomBytes(8).toString("hex")
      await User.findByIdAndUpdate(reg.delegate._id, { digitalIdToken: token })
      count++
    }
  }

  // Also get delegation members and link them
  const delegations = await Delegation.find({ conference: id }).lean()
  for (const del of delegations) {
    for (const member of (del as any).members || []) {
      if (member.isCheckedIn) {
        const user = await User.findOne({ phone: member.checkedInPhone })
        if (user && !user.digitalIdToken) {
          const token = crypto.randomBytes(8).toString("hex")
          user.digitalIdToken = token
          user.delegationId = del._id
          await user.save()
          count++
        }
      }
    }
  }

  return NextResponse.json({ generated: count })
}
