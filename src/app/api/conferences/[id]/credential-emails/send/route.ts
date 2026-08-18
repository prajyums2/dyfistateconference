import { NextResponse } from "next/server"
import { connectDB } from "@/lib/db/mongoose"
import { Conference } from "@/lib/db/models/Conference"
import { User } from "@/lib/db/models/User"
import { CredentialOutbox } from "@/lib/db/models/CredentialOutbox"
import { requireConferenceAdmin } from "@/lib/api-helpers"
import { logAudit } from "@/lib/audit"
import { sendCredentialEmail, isEmailConfigured } from "@/lib/email"

function conferenceSubtitle(c: { venue?: string; startDate?: Date | string; endDate?: Date | string } | null): string {
  if (!c) return ""
  const venue = (c.venue || "").split(",")[0].trim()
  const parts: string[] = []
  if (venue) parts.push(venue)
  if (c.startDate) {
    const fmt = new Intl.DateTimeFormat("en-IN", { month: "short", day: "numeric", year: "numeric" })
    const start = new Date(c.startDate)
    const end = c.endDate ? new Date(c.endDate) : undefined
    const startStr = fmt.format(start)
    const endStr = end ? fmt.format(end) : ""
    const sameMonth = start && end && start.getFullYear() === end.getFullYear() && start.getMonth() === end.getMonth()
    const range = sameMonth
      ? `${startStr.split(",")[0].split(" ")[0]} ${start.getDate()}–${end.getDate()}, ${start.getFullYear()}`
      : `${startStr} – ${endStr}`
    parts.push(range)
  }
  return parts.join(" · ")
}

// Send the queued credential emails to delegates via Gmail SMTP. Failed sends
// stay "queued" so the committee can retry without re-generating passwords.
export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const auth = await requireConferenceAdmin(id)()
  if ("error" in auth) return auth.error

  await connectDB()

  if (!isEmailConfigured()) {
    return NextResponse.json(
      { error: "Email is not configured (GMAIL_USER / GMAIL_APP_PASSWORD missing)" },
      { status: 400 }
    )
  }

  const conference = await Conference.findById(id).select("title venue startDate endDate").lean()
  if (!conference) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const queued = await CredentialOutbox.find({ conference: id, status: "queued" }).sort({ name: 1 }).lean()

  let sent = 0
  const failed: { email: string; error: string }[] = []

  for (const entry of queued as any[]) {
    const delegate = await User.findById(entry.delegate).select("delegateCode").lean()
    try {
      await sendCredentialEmail({
        to: entry.email,
        name: entry.name,
        loginEmail: entry.email,
        password: entry.password,
        delegateCode: (delegate as any)?.delegateCode || "",
        committeeName: entry.committeeName,
        conferenceTitle: conference.title,
        conferenceSubtitle: conferenceSubtitle(conference),
      })
      await CredentialOutbox.updateOne(
        { _id: entry._id },
        { $set: { status: "sent", sentAt: new Date() } }
      )
      sent++
    } catch (err) {
      failed.push({ email: entry.email, error: err instanceof Error ? err.message : String(err) })
    }
  }

  logAudit({
    userId: auth.session.user.id,
    action: "credentials_emailed",
    resource: "conference",
    resourceId: id,
    details: `Sent credential emails to ${sent} delegates${failed.length ? `, ${failed.length} failed` : ""} for "${conference.title}"`,
    ip: _req.headers.get("x-forwarded-for") || _req.headers.get("x-real-ip") || "",
  })

  return NextResponse.json({ sent, failed })
}