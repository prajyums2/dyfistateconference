import { NextResponse } from "next/server"
import { connectDB } from "@/lib/db/mongoose"
import { Delegation } from "@/lib/db/models/Delegation"
import { Registration } from "@/lib/db/models/Registration"
import { User } from "@/lib/db/models/User"
import { Conference } from "@/lib/db/models/Conference"
import { logAudit } from "@/lib/audit"
import { verifyLocation } from "@/lib/verify-location"
import crypto from "crypto"

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params
  await connectDB()

  const delegation = await Delegation.findOne({ checkInToken: token })
    .populate("committee", "name level")
    .lean()

  if (!delegation) {
    return NextResponse.json({ error: "Invalid check-in link" }, { status: 404 })
  }

  if (delegation.checkInTokenExpiresAt && new Date(delegation.checkInTokenExpiresAt) < new Date()) {
    return NextResponse.json({
      error: "expired",
      message: "This check-in QR has expired. Ask the venue staff for a new one.",
      expiredAt: delegation.checkInTokenExpiresAt,
    }, { status: 410 })
  }

  const conference = await Conference.findById(delegation.conference)
    .select("title venue slug")
    .lean()

  return NextResponse.json({
    conference,
    delegation: {
      _id: delegation._id,
      name: delegation.name,
      committee: delegation.committee,
      quota: delegation.quota,
      members: delegation.members,
      checkInTokenExpiresAt: delegation.checkInTokenExpiresAt,
      checkedInAt: delegation.checkedInAt,
      checkedInBy: delegation.checkedInBy,
    },
  })
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params
  const {
    memberIndex, phone, name,
    latitude, longitude, accuracy, spoofScore, spoofReasons,
  } = await req.json()

  if (!phone || !phone.trim()) {
    return NextResponse.json({ error: "Phone number required" }, { status: 400 })
  }

  await connectDB()

  const delegation = await Delegation.findOne({ checkInToken: token })
  if (!delegation) {
    return NextResponse.json({ error: "Invalid check-in link" }, { status: 404 })
  }

  if (delegation.checkInTokenExpiresAt && new Date(delegation.checkInTokenExpiresAt) < new Date()) {
    return NextResponse.json({
      error: "expired",
      message: "This check-in QR has expired. Ask the venue staff for a new one.",
    }, { status: 410 })
  }

  // Location verification
  const conference = await Conference.findById(delegation.conference).select("venueLatitude venueLongitude venueGeofenceRadius").lean()
  const ip = req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "checkin"
  if (latitude != null && longitude != null) {
    const locCheck = await verifyLocation({
      latitude,
      longitude,
      accuracy: accuracy || 0,
      spoofScore: spoofScore || 0,
      spoofReasons: spoofReasons || [],
      venueLatitude: conference?.venueLatitude,
      venueLongitude: conference?.venueLongitude,
      venueGeofenceRadius: conference?.venueGeofenceRadius,
      ip,
    })
    if (!locCheck.verified) {
      logAudit({
        userId: "system",
        action: "checkin_blocked",
        resource: "delegation",
        resourceId: String(delegation._id),
        details: `Check-in blocked for phone ${phone}: ${locCheck.blockReason}`,
        ip,
      })
      return NextResponse.json({
        error: "location_blocked",
        message: locCheck.blockReason,
        proximityMeters: locCheck.proximityMeters,
      }, { status: 403 })
    }
  }

  let checkedInName = ""
  let userId: string | null = null

  if (memberIndex !== undefined && phone) {
    if (!delegation.members[memberIndex]) {
      return NextResponse.json({ error: "Member not found" }, { status: 404 })
    }
    delegation.members[memberIndex].isCheckedIn = true
    delegation.members[memberIndex].checkedInAt = new Date()
    delegation.members[memberIndex].checkedInPhone = phone
    checkedInName = delegation.members[memberIndex].name

    const user = await User.findOne({ phone, role: "delegate" })
    userId = user ? String(user._id) : null

    if (user) {
      const reg = await Registration.findOne({
        conference: delegation.conference,
        delegate: user._id,
      })
      if (!reg) {
        await Registration.create({
          conference: delegation.conference,
          delegate: user._id,
          committee: delegation.committee,
          qrCode: crypto.randomBytes(16).toString("hex"),
          status: "checked_in",
          checkedInAt: new Date(),
        })
      }
    }
  }

  if (name && phone && memberIndex === undefined) {
    const memberEntry: any = {
      name, phone,
      isCheckedIn: true,
      checkedInAt: new Date(),
      checkedInPhone: phone,
    }
    delegation.members.push(memberEntry)
    checkedInName = name

    const user = await User.findOne({ phone, role: "delegate" })
    userId = user ? String(user._id) : null

    if (user) {
      await Registration.create({
        conference: delegation.conference,
        delegate: user._id,
        committee: delegation.committee,
        qrCode: crypto.randomBytes(16).toString("hex"),
        status: "checked_in",
        checkedInAt: new Date(),
      })
    }
  }

  if (!delegation.checkedInAt) {
    delegation.checkedInAt = new Date()
    delegation.checkedInBy = checkedInName || "delegation_rep"
  }

  await delegation.save()

  let geo = ""
  if (latitude && longitude) {
    geo = ` (location: ${latitude},${longitude}${accuracy ? ` ±${accuracy}m` : ""})`
  }
  logAudit({
    userId: userId || "system",
    action: "delegate_checkin",
    resource: "delegation",
    resourceId: String(delegation._id),
    details: `${checkedInName} checked in via delegation QR (phone: ${phone})` + geo,
    ip,
  })

  // Re-fetch user email for the delegate (for seamless auto-login)
  const emailUser = userId ? await User.findById(userId).lean() : null
  return NextResponse.json({ success: true, name: checkedInName, email: emailUser?.email })
}
