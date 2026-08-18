import { NextResponse } from "next/server"
import { connectDB } from "@/lib/db/mongoose"
import { Conference } from "@/lib/db/models/Conference"
import { DelegateCredential } from "@/lib/db/models/DelegateCredential"
import { Registration } from "@/lib/db/models/Registration"
import { auth } from "@/lib/auth/auth"
import { requireRole, requireConferenceAdmin } from "@/lib/api-helpers"
import { verifyLocation } from "@/lib/verify-location"

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  await connectDB()

  const conference = await Conference.findById(id).select("title credentialFormFields").lean()
  if (!conference) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const userId = session.user?.id
  const isAdmin = ["super_admin", "admin"].includes(session.user?.role || "")

  if (isAdmin) {
    const authResult = await requireConferenceAdmin(id)()
    if ("error" in authResult) return authResult.error

    const submissions = await DelegateCredential.find({ conference: id })
      .populate("delegate", "name email")
      .sort({ submittedAt: -1 })
      .lean()
    return NextResponse.json({
      formFields: conference.credentialFormFields,
      submissions,
      total: submissions.length,
    })
  }

  const submission = await DelegateCredential.findOne({ conference: id, delegate: userId }).lean()
  return NextResponse.json({
    formFields: conference.credentialFormFields,
    submission,
  })
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { data, latitude, longitude, accuracy, spoofScore, spoofReasons } = await req.json()
  if (!data || typeof data !== "object") {
    return NextResponse.json({ error: "data object required" }, { status: 400 })
  }

  await connectDB()

  const userId = session.user?.id

  // Verify delegate is registered for this conference
  const registration = await Registration.findOne({ conference: id, delegate: userId })
  if (!registration) {
    return NextResponse.json({ error: "Not registered for this conference" }, { status: 403 })
  }

  const conference = await Conference.findById(id).lean()
  if (!conference) return NextResponse.json({ error: "Not found" }, { status: 404 })

  // Enforce venue geofence when coords are configured
  if (latitude != null && longitude != null && conference.venueLatitude != null && conference.venueLongitude != null) {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || ""
    const result = await verifyLocation({
      latitude: Number(latitude),
      longitude: Number(longitude),
      accuracy: Number(accuracy ?? 0),
      spoofScore: Number(spoofScore ?? 0),
      spoofReasons: Array.isArray(spoofReasons) ? spoofReasons.map(String) : [],
      venueLatitude: conference.venueLatitude,
      venueLongitude: conference.venueLongitude,
      venueGeofenceRadius: conference.venueGeofenceRadius ?? 500,
      ip,
    })
    if (!result.verified) {
      return NextResponse.json(
        { error: "location_blocked", message: result.blockReason },
        { status: 403 }
      )
    }
  }

  const existing = await DelegateCredential.findOne({ conference: id, delegate: userId })
  if (existing) {
    return NextResponse.json(
      { error: "already_submitted", message: "You have already submitted your credential report. It cannot be resubmitted." },
      { status: 409 }
    )
  }

  const credential = await DelegateCredential.create({
    conference: id,
    delegate: userId,
    data,
    submittedAt: new Date(),
  })

  // Successful credential submission marks the delegate checked in
  if (registration.status !== "checked_in") {
    registration.status = "checked_in"
    registration.checkedInAt = new Date()
    await registration.save()
  }

  return NextResponse.json(credential, { status: 201 })
}
