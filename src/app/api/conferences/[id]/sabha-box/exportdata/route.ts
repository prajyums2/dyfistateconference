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

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const authResult = await requireConferenceAdmin(id)()
  if ("error" in authResult) return authResult.error

  await connectDB()

  const data: Record<string, any> = {}

  data.conference = await Conference.findById(id).lean()
  data.delegations = await Delegation.find({ conference: id }).lean()
  data.registrations = await Registration.find({ conference: id }).populate("delegate", "name email phone").lean()
  data.motions = await Motion.find({ conference: id }).lean()
  data.amendments = await Amendment.find({ conference: id }).lean()
  data.floorRequests = await FloorRequest.find({ conference: id }).lean()
  data.speeches = await Speech.find({ conference: id }).lean()
  data.minutes = await MinuteEntry.find({ conference: id }).lean()
  data.credentials = await DelegateCredential.find({ conference: id }).lean()

  return NextResponse.json(data)
}
