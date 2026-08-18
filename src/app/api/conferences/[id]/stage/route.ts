import { NextResponse } from "next/server"
import { connectDB } from "@/lib/db/mongoose"
import { Conference } from "@/lib/db/models/Conference"
import { requireRole, requireConferenceAdmin } from "@/lib/api-helpers"
import { broadcast } from "@/lib/sse"

const STAGES = [
  { id: "registration", label: "Registration", description: "Delegations register and check in" },
  { id: "committee_formation", label: "Committee Formation", description: "Form conference committees" },
  { id: "inauguration", label: "Inauguration", description: "Conference inauguration" },
  { id: "reports", label: "Reports", description: "State committee report & upper committee report" },
  { id: "lunch_discussion", label: "Lunch & Group Discussion", description: "Lunch break with committee discussions" },
  { id: "public_discussion", label: "Public Discussion", description: "Delegates raise issues in reports" },
  { id: "responses", label: "Responses", description: "State & upper committee responses" },
  { id: "credential_report", label: "Credential Report", description: "Credentials committee report" },
  { id: "dissolution", label: "Dissolution", description: "Committees dissolved, vote of thanks" },
]

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  await connectDB()

  const conference = await Conference.findById(id).select("currentStage").lean()
  if (!conference) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const currentIndex = STAGES.findIndex((s) => s.id === conference.currentStage)

  return NextResponse.json({
    stages: STAGES,
    currentStage: conference.currentStage,
    currentIndex,
  })
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const auth = await requireConferenceAdmin(id)()
  if ("error" in auth) return auth.error

  const { stage } = await req.json()

  const validStage = STAGES.find((s) => s.id === stage)
  if (!validStage) {
    return NextResponse.json({ error: "Invalid stage" }, { status: 400 })
  }

  await connectDB()

  const conference = await Conference.findByIdAndUpdate(
    id,
    { currentStage: stage },
    { new: true }
  ).select("currentStage")

  broadcast(id, "stage_change", { currentStage: conference?.currentStage })
  return NextResponse.json(conference)
}
