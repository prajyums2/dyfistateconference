import { connectDB } from "@/lib/db/mongoose"
import { Conference } from "@/lib/db/models/Conference"

// A conference is "active" when it is upcoming or live. The app enforces a
// single active conference at a time — every other non-completed conference is
// kept as draft so delegates never see two conferences at once.
export const ACTIVE_STATUSES = ["upcoming", "live"]

export async function getActiveConference() {
  await connectDB()
  return Conference.findOne({ status: { $in: ACTIVE_STATUSES } })
    .sort({ createdAt: -1 })
    .lean()
}

// Flip every other non-completed conference back to draft so the given
// conference is the only active one.
export async function demoteOtherConferences(activeId: string) {
  await connectDB()
  await Conference.updateMany(
    { _id: { $ne: activeId }, status: { $nin: ["completed"] } },
    { $set: { status: "draft" } }
  )
}
