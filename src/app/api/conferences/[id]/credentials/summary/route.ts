import { NextResponse } from "next/server"
import { connectDB } from "@/lib/db/mongoose"
import { Conference } from "@/lib/db/models/Conference"
import { DelegateCredential } from "@/lib/db/models/DelegateCredential"
import { requireRole, requireConferenceAdmin, requireConferenceAdminOrCommittee } from "@/lib/api-helpers"

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const authResult = await requireConferenceAdminOrCommittee(id, ["credential"])()
  if ("error" in authResult) return authResult.error

  await connectDB()

  const conference = await Conference.findById(id).select("title credentialFormFields").lean()
  if (!conference) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const submissions = await DelegateCredential.find({ conference: id })
    .populate("delegate", "name email phone")
    .lean()

  const fields = conference.credentialFormFields || []
  const total = submissions.length

  const tallies: Record<string, Record<string, number>> = {}
  const oldest: { name: string; dob: string; age: number } | null = null
  let oldestPerson: { name: string; dob: string; age: number } | null = null

  for (const field of fields) {
    if (field.type === "date") continue
    const tally: Record<string, number> = {}
    for (const sub of submissions) {
      const val = (sub.data as any)?.[field.key]
      if (val && typeof val === "string") {
        tally[val] = (tally[val] || 0) + 1
      }
    }
    tallies[field.key] = tally
  }

  // Find oldest
  for (const sub of submissions) {
    const dobStr = (sub.data as any)?.dob
    if (dobStr) {
      const dob = new Date(dobStr)
      if (!isNaN(dob.getTime())) {
        const age = Math.floor((Date.now() - dob.getTime()) / (365.25 * 24 * 60 * 60 * 1000))
        if (!oldestPerson || dob < new Date(oldestPerson.dob)) {
          oldestPerson = {
            name: (sub.delegate as any)?.name || "Unknown",
            dob: dobStr,
            age,
          }
        }
      }
    }
  }

  // Pending cases summary
  let pendingCasesTotal = 0
  let pendingCasesWithDetails: { name: string; details: string }[] = []
  for (const sub of submissions) {
    const data = sub.data as any
    if (data?.pendingCases === "Yes" || data?.pendingCases === "yes") {
      pendingCasesTotal++
      if (data?.pendingCaseDetails) {
        pendingCasesWithDetails.push({
          name: (sub.delegate as any)?.name || "Unknown",
          details: data.pendingCaseDetails,
        })
      }
    }
  }

  return NextResponse.json({
    total,
    fieldTallies: tallies,
    oldest: oldestPerson,
    pendingCases: {
      total: pendingCasesTotal,
      details: pendingCasesWithDetails,
    },
    submissions: submissions.map((s: any) => ({
      delegate: s.delegate,
      data: s.data,
    })),
  })
}
