import { NextResponse } from "next/server"
import { connectDB } from "@/lib/db/mongoose"
import { ConferenceCommittee } from "@/lib/db/models/ConferenceCommittee"
import { requireRole, requireConferenceAdmin } from "@/lib/api-helpers"
import { logAudit } from "@/lib/audit"

const COMMITTEE_TYPES = [
  { type: "presidium", label: "Presidium", description: "Controls the conference proceedings" },
  { type: "upper", label: "Upper Committee", description: "Central committee evaluators" },
  { type: "credential", label: "Credential Committee", description: "Collects delegate data and reports" },
  { type: "prameyam", label: "Prameyam Committee", description: "Drafts and presents motions" },
  { type: "minutes", label: "Minutes Committee", description: "Records conference minutes" },
]

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  await connectDB()

  const committees = await ConferenceCommittee.find({ conference: id })
    .populate("members.delegate", "name email")
    .lean()

  return NextResponse.json({ committees, types: COMMITTEE_TYPES })
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const auth = await requireConferenceAdmin(id)()
  if ("error" in auth) return auth.error

  const { type, members } = await req.json()

  await connectDB()

  const typeInfo = COMMITTEE_TYPES.find((t) => t.type === type)
  if (!typeInfo) {
    return NextResponse.json({ error: "Invalid committee type" }, { status: 400 })
  }

  // One member instance per delegate — no duplicates within/across committees
  const memberList = Array.isArray(members) ? members : []
  const seen = new Set<string>()
  const uniqueMembers = memberList.filter((m: any) => {
    const key = m?.delegate?.toString?.() || String(m?.delegate || "")
    if (!key || seen.has(key)) return false
    seen.add(key)
    return true
  })

  let committee = await ConferenceCommittee.findOne({ conference: id, type })
  if (committee) {
    committee.members = uniqueMembers
    if (!committee.formedAt) committee.formedAt = new Date()
    await committee.save()
  } else {
    committee = await ConferenceCommittee.create({
      conference: id,
      type,
      name: typeInfo.label,
      members: uniqueMembers,
      formedAt: new Date(),
    })
  }

  const populated = await ConferenceCommittee.findById(committee._id)
    .populate("members.delegate", "name email")
    .lean()

  logAudit({
    userId: auth.session.user.id,
    action: "committee_formed",
    resource: "conference_committee",
    resourceId: String(committee._id),
    details: `${typeInfo.label} committee formed with ${uniqueMembers.length} members`,
    ip: req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "",
  })

  return NextResponse.json(populated, { status: 201 })
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const auth = await requireConferenceAdmin(id)()
  if ("error" in auth) return auth.error

  const { type } = await req.json()

  await connectDB()

  await ConferenceCommittee.findOneAndUpdate(
    { conference: id, type },
    { dissolvedAt: new Date(), members: [] }
  )

  return NextResponse.json({ success: true })
}
