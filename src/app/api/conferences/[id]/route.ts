import { NextResponse } from "next/server"
import { connectDB } from "@/lib/db/mongoose"
import { Conference } from "@/lib/db/models/Conference"
import { requireRole, requireConferenceAdmin, requireSuperAdmin } from "@/lib/api-helpers"
import { geocodeAddress } from "@/lib/geocode"
import crypto from "crypto"

function generateAccessCode(): string {
  return crypto.randomBytes(3).toString("hex").toUpperCase().slice(0, 6)
}

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  await connectDB()
  const conference = await Conference.findById(id).populate("admins", "name email").lean()
  if (!conference) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }
  return NextResponse.json(conference)
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const auth = await requireConferenceAdmin(id)()
  if ("error" in auth) return auth.error

  const body = await req.json()
  await connectDB()

  const allowed = ["title", "level", "description", "venue", "startDate", "endDate", "status", "settings", "venueLatitude", "venueLongitude", "venueGeofenceRadius"]
  const update: Record<string, unknown> = {}

  for (const key of allowed) {
    if (body[key] !== undefined) {
      if (key === "startDate" || key === "endDate") {
        update[key] = new Date(body[key])
      } else if (key === "venueLatitude" || key === "venueLongitude" || key === "venueGeofenceRadius") {
        update[key] = body[key] === "" || body[key] === null ? null : Number(body[key])
      } else {
        update[key] = body[key]
      }
    }
  }

  if (body.venue && body.venue !== (await Conference.findById(id).select("venue").lean())?.venue) {
    const geo = await geocodeAddress(body.venue)
    if (geo) {
      update.venueLatitude = geo.lat
      update.venueLongitude = geo.lng
    }
  }

  if (body.regenerateAccessCode) {
    update.accessCode = generateAccessCode()
  }

  const conference = await Conference.findByIdAndUpdate(id, update, { new: true }).lean()
  if (!conference) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }

  // Enforce a single active conference: only the conference just set to
  // upcoming/live may be active. Every other non-completed conference is
  // flipped back to draft so delegates never see two active conferences.
  if (conference.status === "live" || conference.status === "upcoming") {
    await Conference.updateMany(
      { _id: { $ne: id }, status: { $nin: ["completed"] } },
      { $set: { status: "draft" } }
    )
  }

  return NextResponse.json(conference)
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireSuperAdmin()()
  if ("error" in auth) return auth.error

  const { id } = await params
  await connectDB()
  const conference = await Conference.findByIdAndDelete(id).lean()
  if (!conference) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }
  return NextResponse.json({ success: true })
}
