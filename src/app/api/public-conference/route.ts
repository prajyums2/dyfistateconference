import { NextResponse } from "next/server"
import { connectDB } from "@/lib/db/mongoose"
import { Conference } from "@/lib/db/models/Conference"

// Public metadata for the single active conference (no auth required).
export async function GET() {
  await connectDB()
  const conference = await Conference.findOne({
    status: { $in: ["upcoming", "live"] },
  })
    .sort({ createdAt: -1 })
    .select("title venue startDate endDate status settings slug")
    .lean()
  return NextResponse.json({ conference })
}