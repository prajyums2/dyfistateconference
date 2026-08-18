import { NextResponse } from "next/server"
import { connectDB } from "@/lib/db/mongoose"
import { Registration } from "@/lib/db/models/Registration"
import { User } from "@/lib/db/models/User"
import { Conference } from "@/lib/db/models/Conference"
import { Committee } from "@/lib/db/models/Committee"
import { Delegation } from "@/lib/db/models/Delegation"
import { requireRole, requireConferenceAdmin } from "@/lib/api-helpers"
import { logAudit } from "@/lib/audit"
import bcrypt from "bcryptjs"

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const auth = await requireConferenceAdmin(id)()
  if ("error" in auth) return auth.error

  const { delegates } = await req.json()

  if (!Array.isArray(delegates) || delegates.length === 0) {
    return NextResponse.json({ error: "delegates array required" }, { status: 400 })
  }

  await connectDB()

  const conference = await Conference.findById(id)
  if (!conference) return NextResponse.json({ error: "Conference not found" }, { status: 404 })

  const committees = await Committee.find({ isActive: true }).lean()
  const normalized = new Map<string, string>()
  for (const c of committees) normalized.set(normalizeName(c.name), c._id.toString())

  const defaultPassword = "dyfi@123"
  const hashed = bcrypt.hashSync(defaultPassword, 12)

  const results = { created: 0, skipped: 0, errors: [] as string[] }

  for (const row of delegates) {
    const name = (row.name || row.fullName || "").trim()
    const email = (row.email || "").trim().toLowerCase()
    const district = (row.district || row.delegation || "").trim()
    const phone = (row.phone || "").trim()
    const organization = (row.organization || district || "").trim()
    const designation = (row.designation || "").trim()

    if (!name || !email) {
      results.errors.push(`Skipped row: missing name or email (${name} / ${email})`)
      results.skipped++
      continue
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      results.errors.push(`Skipped ${name}: invalid email "${email}"`)
      results.skipped++
      continue
    }

    let committeeId = row.committeeId as string | undefined
    if (!committeeId && district) {
      committeeId = normalized.get(normalizeName(district))
        || normalized.get(normalizeName(`${district} District Committee`))
    }
    if (!committeeId) {
      results.errors.push(`Skipped ${name}: no committee matched for "${district || "—"}"`)
      results.skipped++
      continue
    }

    let user = await User.findOne({ email })
    if (!user) {
      user = await User.create({
        email,
        password: hashed,
        name,
        role: "delegate",
        phone,
        organization,
        designation,
      })
    }

    const existing = await Registration.findOne({ conference: id, delegate: user._id })
    if (existing) {
      results.skipped++
      continue
    }

    const delegation = await Delegation.findOne({ conference: id, committee: committeeId })
    if (delegation && !delegation.members.some((m: any) => m.name === name)) {
      delegation.members.push({ name, phone, isCheckedIn: false })
      await delegation.save()
    }

    await Registration.create({
      conference: id,
      delegate: user._id,
      committee: committeeId,
      status: "approved",
    })
    results.created++
  }

  await logAudit({
    userId: auth.session.user.id,
    action: "delegates_bulk_imported",
    resource: "conference",
    resourceId: id,
    details: `Bulk imported ${results.created} delegates (${results.skipped} skipped) from file`,
    ip: req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "",
  })

  return NextResponse.json({ ...results, defaultPassword })
}

function normalizeName(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]/g, "").trim()
}
