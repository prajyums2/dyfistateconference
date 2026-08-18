import { NextResponse } from "next/server"
import { connectDB } from "@/lib/db/mongoose"
import { Conference } from "@/lib/db/models/Conference"
import { Committee } from "@/lib/db/models/Committee"

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const slug = (await params).slug
  // Try to get from the dynamic segment
  // The actual slug comes from the URL path
  return await handleGet(slug)
}

// Also export a handler for the /api/conferences/[id]/register path
export async function handleGet(slug: string) {
  await connectDB()
  const conference = await Conference.findOne({ slug }).lean()
  if (!conference) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const committees = await Committee.find({ level: conference.level, isActive: true }).sort({ name: 1 }).lean()
  return NextResponse.json({ conference, committees })
}
