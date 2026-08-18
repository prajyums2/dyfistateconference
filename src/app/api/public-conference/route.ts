import { NextResponse } from "next/server"
import { connectDB } from "@/lib/db/mongoose"
import { getActiveConference } from "@/lib/active-conference"

// Public metadata for the single active conference (no auth required).
export async function GET() {
  await connectDB()
  const conference = await getActiveConference()
  const select = (c: any) => ({
    title: c.title,
    slug: c.slug,
    venue: c.venue,
    startDate: c.startDate,
    endDate: c.endDate,
    status: c.status,
    level: c.level,
    settings: c.settings,
  })
  return NextResponse.json({ conference: conference ? select(conference) : null })
}