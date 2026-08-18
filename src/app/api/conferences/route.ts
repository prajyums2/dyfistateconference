import { NextResponse } from "next/server"
import { connectDB } from "@/lib/db/mongoose"
import { Conference } from "@/lib/db/models/Conference"
import { requireRole, requireSuperAdmin } from "@/lib/api-helpers"
import { geocodeAddress } from "@/lib/geocode"
import crypto from "crypto"

function generateAccessCode(): string {
  return crypto.randomBytes(3).toString("hex").toUpperCase().slice(0, 6)
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .trim()
}

export async function GET() {
  const auth = await requireRole(["super_admin", "admin"])()
  if ("error" in auth) return auth.error

  await connectDB()

  let conferences
  if (auth.session.user.role === "super_admin") {
    conferences = await Conference.find({}).sort({ createdAt: -1 }).lean()
  } else {
    conferences = await Conference.find({ admins: auth.session.user.id })
      .sort({ createdAt: -1 })
      .lean()
  }

  return NextResponse.json(conferences)
}

export async function POST(req: Request) {
  const auth = await requireSuperAdmin()()
  if ("error" in auth) return auth.error

  const body = await req.json()
  await connectDB()

  const { title, level, description, venue, venueLatitude, venueLongitude, venueGeofenceRadius, startDate, endDate } = body

  if (!title || !level || !venue || !startDate || !endDate) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
  }

  let slug = slugify(title)
  const existing = await Conference.findOne({ slug })
  if (existing) {
    slug = `${slug}-${Date.now().toString(36)}`
  }

  // Coordinates pinned on the venue map take precedence over address geocoding.
  const hasPinnedCoords =
    typeof venueLatitude === "number" &&
    typeof venueLongitude === "number" &&
    !Number.isNaN(venueLatitude) &&
    !Number.isNaN(venueLongitude)
  let geo: { lat?: number; lng?: number } | null = null
  if (!hasPinnedCoords) {
    geo = await geocodeAddress(venue)
  }

  const conference = await Conference.create({
    title,
    slug,
    level,
    description: description || "",
    venue,
    venueLatitude: hasPinnedCoords ? venueLatitude : geo?.lat || undefined,
    venueLongitude: hasPinnedCoords ? venueLongitude : geo?.lng || undefined,
    venueGeofenceRadius:
      typeof venueGeofenceRadius === "number" && venueGeofenceRadius > 0 ? venueGeofenceRadius : 500,
    startDate: new Date(startDate),
    endDate: new Date(endDate),
    accessCode: generateAccessCode(),
    createdBy: auth.session.user.id,
    admins: [auth.session.user.id],
    status: "draft",
    settings: {
      allowPublicRegistration: false,
      requireAccessCode: true,
    },
  })

  return NextResponse.json(conference, { status: 201 })
}
