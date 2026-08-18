import { NextResponse } from "next/server"
import { connectDB } from "@/lib/db/mongoose"
import { Certificate } from "@/lib/db/models/Certificate"
import { Registration } from "@/lib/db/models/Registration"
import { requireRole, requireConferenceAdmin } from "@/lib/api-helpers"

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const conferenceId = searchParams.get("conferenceId")
  const delegateId = searchParams.get("delegateId")

  const query: Record<string, unknown> = {}
  if (conferenceId) query.conference = conferenceId
  if (delegateId) query.delegate = delegateId

  await connectDB()
  const certs = await Certificate.find(query)
    .populate("delegate", "name")
    .populate("conference", "title")
    .lean()

  return NextResponse.json(certs)
}

export async function POST(req: Request) {
  const { registrationId } = await req.json()
  await connectDB()

  const registration = await Registration.findById(registrationId)
    .populate("conference", "title")
    .populate("delegate", "name")
    .populate("committee", "name")

  if (!registration) return NextResponse.json({ error: "Registration not found" }, { status: 404 })

  const auth = await requireConferenceAdmin(String(registration.conference._id))()
  if ("error" in auth) return auth.error

  const existing = await Certificate.findOne({ registration: registrationId })
  if (existing) return NextResponse.json(existing)

  const certificate = await Certificate.create({
    registration: registrationId,
    conference: registration.conference._id,
    delegate: registration.delegate._id,
    certificateUrl: `/api/certificates/${registration._id}/download`,
    generatedAt: new Date(),
  })

  return NextResponse.json(certificate, { status: 201 })
}
