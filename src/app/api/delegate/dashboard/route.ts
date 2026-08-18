import { NextResponse } from "next/server"
import { connectDB } from "@/lib/db/mongoose"
import { Registration } from "@/lib/db/models/Registration"
import { User } from "@/lib/db/models/User"
import { DelegateCredential } from "@/lib/db/models/DelegateCredential"
import { auth } from "@/lib/auth/auth"
import { nextDelegateCode } from "@/lib/delegate-codes"
import QRCode from "qrcode"

export const dynamic = "force-dynamic"

export async function GET() {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  await connectDB()

  const user = await User.findById(session.user.id).select("name email phone delegationId delegateCode designation").lean()
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 })

  const registration = await Registration.findOne({ delegate: session.user.id })
    .populate("conference", "title slug venue status startDate endDate")
    .populate("committee", "name")
    .sort({ createdAt: -1 })
    .lean()

  if (!registration || !registration.conference) {
    return NextResponse.json({
      profile: {
        name: user.name,
        delegateId: user.delegateCode || "",
        district: "",
        designation: user.designation || "",
        credentialStatus: "not_started",
        isCheckedIn: false,
        conferenceName: "",
        conferenceSlug: "",
        conferenceId: "",
        conferenceStartDate: "",
        conferenceEndDate: "",
        unreadNoticesCount: 0,
      },
    })
  }

  const reg = registration as any
  const conference = reg.conference
  let code = reg.delegateCode || user.delegateCode
  if (!code) {
    code = await nextDelegateCode(String(conference._id), reg.committee?.name || "")
    await Registration.updateOne({ _id: reg._id }, { $set: { delegateCode: code } })
  }

  const credential = await DelegateCredential.findOne({
    conference: reg.conference._id,
    delegate: session.user.id,
  }).lean()

  const isCheckedIn = reg.status === "checked_in"
  const credentialStatus = credential
    ? isCheckedIn
      ? "approved"
      : "pending"
    : "not_started"

  let qrCodeUrl: string | null = null
  try {
    qrCodeUrl = await QRCode.toDataURL(code, { width: 240, margin: 1 })
  } catch {
    qrCodeUrl = null
  }

  return NextResponse.json({
    profile: {
      name: user.name,
      delegateId: code,
      district: reg.committee?.name || "",
      designation: user.designation || "",
      qrCodeUrl: qrCodeUrl || undefined,
      credentialStatus,
      isCheckedIn,
      conferenceName: conference.title,
      conferenceSlug: conference.slug,
      conferenceId: String(conference._id),
      conferenceStartDate: conference.startDate,
      conferenceEndDate: conference.endDate,
      unreadNoticesCount: 0,
    },
  })
}