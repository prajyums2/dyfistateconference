import { NextResponse } from "next/server"
import { connectDB } from "@/lib/db/mongoose"
import { Conference } from "@/lib/db/models/Conference"
import { Registration } from "@/lib/db/models/Registration"
import { Committee } from "@/lib/db/models/Committee"
import { requireRole, requireConferenceAdmin } from "@/lib/api-helpers"
import crypto from "crypto"

export async function POST(req: Request) {
  const { conferenceId, delegateId, committeeId } = await req.json()
  if (!conferenceId || !delegateId || !committeeId) {
    return NextResponse.json({ error: "Missing fields" }, { status: 400 })
  }

  const auth = await requireConferenceAdmin(conferenceId)()
  if ("error" in auth) return auth.error

  await connectDB()

  const existing = await Registration.findOne({ conference: conferenceId, delegate: delegateId })
  if (existing) return NextResponse.json({ error: "Already registered" }, { status: 409 })

  const committee = await Committee.findById(committeeId)
  if (!committee) return NextResponse.json({ error: "Committee not found" }, { status: 404 })

  const conference = await Conference.findById(conferenceId)
  if (!conference) return NextResponse.json({ error: "Conference not found" }, { status: 404 })

  const config = conference.committeeConfigs?.find((c: any) => c.level === committee.level)
  if (config) {
    const count = await Registration.countDocuments({ conference: conferenceId, committee: committeeId })
    if (count >= config.maxDelegates) {
      return NextResponse.json({ error: "Quota full for this committee" }, { status: 400 })
    }
  }

  const qrCode = crypto.randomBytes(16).toString("hex")
  const registration = await Registration.create({ conference: conferenceId, delegate: delegateId, committee: committeeId, qrCode, status: "approved" })
  return NextResponse.json(registration, { status: 201 })
}
