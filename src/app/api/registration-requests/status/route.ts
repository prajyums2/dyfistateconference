import { NextResponse } from "next/server"
import { connectDB } from "@/lib/db/mongoose"
import { RegistrationRequest } from "@/lib/db/models/RegistrationRequest"

// Public status lookup so a delegate who submitted an application can track it
// (even after a refresh) without being an admin.
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const conferenceId = searchParams.get("conferenceId")
  const email = (searchParams.get("email") || "").trim().toLowerCase()
  const id = searchParams.get("id")

  if (!conferenceId || !email || !email.includes("@")) {
    return NextResponse.json({ error: "conferenceId and email required" }, { status: 400 })
  }

  await connectDB()

  const query: any = { conference: conferenceId, email }
  if (id && /^[0-9a-f]{24}$/i.test(id)) query._id = id

  const request = await RegistrationRequest.findOne(query)
    .select("status createdAt updatedAt approvedAt delegateCode committee")
    .lean()
    .catch(() => null)

  if (!request) {
    return NextResponse.json({ found: false })
  }

  return NextResponse.json({
    found: true,
    status: request.status,
    createdAt: request.createdAt,
    approvedAt: request.approvedAt ?? undefined,
    delegateCode: request.delegateCode ?? undefined,
  })
}