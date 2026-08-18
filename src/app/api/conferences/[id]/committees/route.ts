import { NextResponse } from "next/server"
import { connectDB } from "@/lib/db/mongoose"
import { Conference } from "@/lib/db/models/Conference"
import { Committee } from "@/lib/db/models/Committee"
import { requireRole, requireConferenceAdmin } from "@/lib/api-helpers"

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  await connectDB()
  const conference = await Conference.findById(id).lean()
  if (!conference) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }

  const committees = await Committee.find({}).sort({ level: 1, name: 1 }).lean()

  return NextResponse.json({
    configs: conference.committeeConfigs || [],
    available: committees,
  })
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const auth = await requireConferenceAdmin(id)()
  if ("error" in auth) return auth.error

  const { committeeConfigs } = await req.json()
  await connectDB()

  const conference = await Conference.findById(id)
  if (!conference) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }

  conference.committeeConfigs = committeeConfigs
  await conference.save()

  return NextResponse.json(conference.committeeConfigs)
}
