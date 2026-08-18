import { NextResponse } from "next/server"
import { auth } from "@/lib/auth/auth"
import { connectDB } from "@/lib/db/mongoose"
import { Conference } from "@/lib/db/models/Conference"
import { ConferenceCommittee } from "@/lib/db/models/ConferenceCommittee"
import { getConferenceAccess } from "@/lib/api-helpers"

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const session = await auth()
  if (!session) {
    return NextResponse.json({ isSuperAdmin: false, isConferenceAdmin: false, committeeTypes: [] })
  }

  await connectDB()
  const conference = await Conference.findById(id).select("title admins").lean()
  if (!conference) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const { isSuperAdmin, isConferenceAdmin, committeeTypes } = await getConferenceAccess(
    session.user.id,
    id
  )

  // super_admin & conference admins can reach every committee's dashboard.
  const showTypes = isSuperAdmin || isConferenceAdmin
    ? ["presidium", "upper", "credential", "prameyam", "minutes"]
    : committeeTypes

  return NextResponse.json({
    conferenceTitle: conference.title,
    isSuperAdmin,
    isConferenceAdmin,
    committeeTypes: showTypes,
  })
}
