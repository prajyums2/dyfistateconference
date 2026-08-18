import { NextResponse } from "next/server"
import { connectDB } from "@/lib/db/mongoose"
import { Conference } from "@/lib/db/models/Conference"
import { Delegation } from "@/lib/db/models/Delegation"
import { Registration } from "@/lib/db/models/Registration"
import { Motion } from "@/lib/db/models/Motion"
import { Amendment } from "@/lib/db/models/Amendment"
import { FloorRequest } from "@/lib/db/models/FloorRequest"
import { Speech } from "@/lib/db/models/Speech"
import { MinuteEntry } from "@/lib/db/models/MinuteEntry"
import { DelegateCredential } from "@/lib/db/models/DelegateCredential"
import { requireRole, requireConferenceAdmin } from "@/lib/api-helpers"

const models: Record<string, any> = {
  delegations: Delegation,
  registrations: Registration,
  motions: Motion,
  amendments: Amendment,
  floorRequests: FloorRequest,
  speeches: Speech,
  minutes: MinuteEntry,
  credentials: DelegateCredential,
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const authResult = await requireConferenceAdmin(id)()
  if ("error" in authResult) return authResult.error

  const data = await req.json()

  await connectDB()

  let total = 0
  for (const [key, Model] of Object.entries(models)) {
    const items = data[key]
    if (!Array.isArray(items)) continue
    for (const item of items) {
      const { _id, __v, createdAt, updatedAt, ...rest } = item
      rest.conference = id
      await Model.findOneAndUpdate({ _id: item._id }, rest, { upsert: true })
      total++
    }
  }

  return NextResponse.json({ imported: total })
}
