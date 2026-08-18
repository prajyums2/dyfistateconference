import { NextResponse } from "next/server"
import { connectDB } from "@/lib/db/mongoose"
import { Conference } from "@/lib/db/models/Conference"
import { DelegateCredential } from "@/lib/db/models/DelegateCredential"
import { requireRole, requireConferenceAdmin } from "@/lib/api-helpers"

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const authResult = await requireConferenceAdmin(id)()
  if ("error" in authResult) return authResult.error

  await connectDB()

  void request

  const conference = await Conference.findById(id).select("title venue startDate endDate credentialFormFields").lean()
  if (!conference) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const submissions = await DelegateCredential.find({ conference: id })
    .populate("delegate", "name email phone")
    .lean()

  const fields = conference.credentialFormFields || []
  const total = submissions.length

  // Calculate tallies
  const tallies: Record<string, Record<string, number>> = {}
  let oldest = { name: "", dob: "", age: 0 }
  for (const field of fields) {
    if (field.type === "date") continue
    const tally: Record<string, number> = {}
    for (const sub of submissions) {
      const val = (sub.data as any)?.[field.key]
      if (val && typeof val === "string") tally[val] = (tally[val] || 0) + 1
    }
    tallies[field.key] = tally
  }

  for (const sub of submissions) {
    const dobStr = (sub.data as any)?.dob
    if (dobStr) {
      const dob = new Date(dobStr)
      if (!isNaN(dob.getTime()) && (!oldest.name || dob < new Date(oldest.dob))) {
        oldest = { name: (sub.delegate as any)?.name || "Unknown", dob: dobStr, age: Math.floor((Date.now() - dob.getTime()) / (365.25 * 24 * 60 * 60 * 1000)) }
      }
    }
  }

  let casesTotal = 0; const casesDetails: { name: string; details: string }[] = []
  for (const sub of submissions) {
    const d: any = sub.data
    if (d?.pendingCases === "Yes" || d?.pendingCases === "yes") {
      casesTotal++
      if (d?.pendingCaseDetails) casesDetails.push({ name: (sub.delegate as any)?.name || "Unknown", details: d.pendingCaseDetails })
    }
  }

  const bar = (label: string, count: number, max: number) =>
    `<div style="display:flex;align-items:center;margin:4px 0;gap:8px">
      <span style="width:160px;font-size:11px;color:#555;text-align:right;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${label}</span>
      <div style="flex:1;height:22px;background:#f0f0f0;border-radius:4px;overflow:hidden">
        <div style="height:100%;width:${max > 0 ? (count / max) * 100 : 0}%;background:#dc2626;border-radius:4px;display:flex;align-items:center;justify-content:flex-end;padding-right:6px;font-size:10px;color:white;font-weight:600;min-width:fit-content${count > 0 ? ";padding-left:6px" : ""}">${count > 0 ? count : ""}</div>
      </div>
      <span style="width:30px;font-size:11px;color:#888">${count}</span>
    </div>`

  let slides = `<div class="slide" style="display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center">
    <h1 style="font-size:2.5rem;color:#1a1a1a;margin-bottom:0.5rem">${conference.title}</h1>
    <p style="font-size:1.1rem;color:#666">Credentials Committee Report</p>
    <p style="font-size:0.9rem;color:#999;margin-top:2rem">${conference.venue} | ${new Date(conference.startDate).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</p>
    <p style="font-size:0.8rem;color:#999;margin-top:0.5rem">Total Delegates: ${total}</p>
  </div>`

  slides += `<div class="slide">
    <h2 style="font-size:1.5rem;color:#1a1a1a;margin-bottom:1.5rem">📊 Overview</h2>
    <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:1rem">
      <div style="background:#fef2f2;border-radius:12px;padding:1.5rem;text-align:center">
        <div style="font-size:2rem;font-weight:700;color:#dc2626">${total}</div>
        <div style="font-size:0.8rem;color:#666;margin-top:0.3rem">Total Delegates</div>
      </div>
      <div style="background:#fef2f2;border-radius:12px;padding:1.5rem;text-align:center">
        <div style="font-size:2rem;font-weight:700;color:#dc2626">${oldest.name || "—"}</div>
        <div style="font-size:0.8rem;color:#666;margin-top:0.3rem">Oldest Delegate (Age ${oldest.age || "—"})</div>
      </div>
      <div style="background:#fef2f2;border-radius:12px;padding:1.5rem;text-align:center">
        <div style="font-size:2rem;font-weight:700;color:#d97706">${casesTotal}</div>
        <div style="font-size:0.8rem;color:#666;margin-top:0.3rem">Pending Cases Reported</div>
      </div>
    </div>
  </div>`

  for (const [key, tally] of Object.entries(tallies)) {
    const field = fields.find((f: any) => f.key === key)
    if (!field || Object.keys(tally).length === 0) continue
    const sorted = Object.entries(tally).sort((a, b) => b[1] - a[1])
    const maxVal = sorted[0]?.[1] || 1
    slides += `<div class="slide">
      <h2 style="font-size:1.3rem;color:#1a1a1a;margin-bottom:1rem">${field.label}</h2>
      ${sorted.map(([v, c]) => bar(v, c, maxVal)).join("")}
    </div>`
  }

  if (casesDetails.length > 0) {
    slides += `<div class="slide">
      <h2 style="font-size:1.3rem;color:#1a1a1a;margin-bottom:1rem">⚠️ Pending Criminal Cases</h2>
      ${casesDetails.map((c) => `<div style="background:#fffbeb;border:1px solid #fde68a;border-radius:8px;padding:12px;margin-bottom:8px"><strong style="font-size:13px">${c.name}</strong><p style="font-size:12px;color:#666;margin-top:4px">${c.details}</p></div>`).join("")}
    </div>`
  }

  slides += `<div class="slide" style="display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center">
    <div style="font-size:3rem;margin-bottom:1rem">✅</div>
    <h2 style="font-size:1.5rem;color:#1a1a1a">Report Complete</h2>
    <p style="font-size:0.9rem;color:#666;margin-top:0.5rem">Generated on ${new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</p>
  </div>`

  const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0">
<title>Credentials Report - ${conference.title}</title>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
  body { background: #f5f5f5; }
  .slide { min-height: 100vh; padding: 3rem 4rem; max-width: 900px; margin: 0 auto; background: white; box-shadow: 0 1px 3px rgba(0,0,0,0.1); margin-bottom: 2px; }
  @media print { .slide { min-height: 100vh; page-break-after: always; box-shadow: none; margin: 0; } body { background: white; } }
  @media (max-width: 600px) { .slide { padding: 1.5rem; } }
</style></head>
<body>${slides}
<script>
  document.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight" || e.key === "ArrowDown") window.scrollBy(0, window.innerHeight)
    if (e.key === "ArrowLeft" || e.key === "ArrowUp") window.scrollBy(0, -window.innerHeight)
  })
</script></body></html>`

  return new NextResponse(html, {
    headers: { "Content-Type": "text/html; charset=utf-8", "Content-Disposition": "inline; filename=credentials-report.html" },
  })
}
