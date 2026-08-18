"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import SearchableSelect from "@/components/searchable-select"
import { ArrowRight, Loader2 } from "lucide-react"

const LOGO = "/739855454_1494762846024297_5690446040291900008_n.jpeg"

export default function OnboardingPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [phone, setPhone] = useState("")
  const [committee, setCommittee] = useState("")
  const [committees, setCommittees] = useState<{ _id: string; name: string; level: string }[]>([])
  const [designation, setDesignation] = useState("")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    let settled = 0
    const after = () => { settled++; if (settled >= 2) setLoading(false) }
    fetch("/api/registration?my=true")
      .then((r) => r.json())
      .then((regs) => {
        const reg = Array.isArray(regs) ? regs[0] : null
        if (reg?.committee) setCommittee(reg.committee.name || "")
      })
      .catch(() => {})
      .finally(after)
    fetch("/api/user/profile")
      .then((r) => r.json())
      .then((d) => {
        if (d?.error) { router.push("/login"); return }
        setPhone(d.phone || "")
        if (d.organization) setCommittee(d.organization)
        setDesignation(d.designation || "")
      })
      .catch(() => router.push("/login"))
      .finally(after)
    fetch("/api/committees")
      .then((r) => r.json())
      .then((list) => setCommittees(Array.isArray(list) ? list : []))
      .catch(() => {})
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError("")
    if (!phone.trim()) { setError("Phone number is required"); return }
    const validCommittees = committees.filter((c) => c.level === "district")
    if (!committee.trim()) { setError("Please choose your committee"); return }
    if (!validCommittees.some((c) => c.name === committee)) { setError("Please pick a committee from the list"); return }
    setSaving(true)
    const res = await fetch("/api/user/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone: phone.trim(), organization: committee, designation: designation.trim() }),
    })
    setSaving(false)
    if (!res.ok) {
      const d = await res.json().catch(() => ({}))
      setError(d.error || "Failed to save")
      return
    }
    router.replace("/dashboard")
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-surface-dim flex items-center justify-center">
        <Loader2 className="w-5 h-5 animate-spin text-primary" />
      </div>
    )
  }

  const inputCls =
    "w-full rounded-xl border border-outline-variant bg-surface-container-low px-4 py-3 text-sm text-on-surface placeholder:text-on-surface-variant/50 focus:border-primary focus:ring-1 focus:ring-primary focus:bg-surface focus:outline-none transition-all"

  return (
    <div className="min-h-screen bg-surface-dim text-on-surface flex flex-col">
      <header className="bg-surface border-b border-outline-variant sticky top-0 z-40">
        <div className="mx-auto max-w-3xl px-4 h-16 flex items-center gap-3">
          <img src={LOGO} alt="DYFI" className="h-9 w-auto object-contain" />
          <div>
            <p className="font-momentum text-sm font-extrabold text-tertiary leading-tight">Complete your profile</p>
            <p className="text-[11px] text-on-surface-variant">One-time step before your dashboard</p>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-lg mx-auto w-full p-4 pt-8">
        <form onSubmit={handleSubmit} className="rounded-2xl border border-outline-variant bg-surface p-5 shadow-soft space-y-5">
          <div className="mb-1">
            <h1 className="font-momentum text-xl font-extrabold text-tertiary tracking-tight">Contact Information</h1>
            <p className="text-sm text-on-surface-variant mt-1.5">Your contact details are required for venue check-in.</p>
          </div>

          <div className="space-y-1.5">
            <label className="block pl-1 font-momentum text-xs font-extrabold uppercase tracking-wider text-on-surface-variant">
              Phone Number <span className="text-error">*</span>
            </label>
            <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)}
              placeholder="+91"
              className={inputCls} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="space-y-1.5">
              <label className="block pl-1 font-momentum text-xs font-extrabold uppercase tracking-wider text-on-surface-variant">
                Committee <span className="text-error">*</span>
              </label>
              <SearchableSelect
                value={committee}
                onSelect={setCommittee}
                placeholder="Select your district committee"
                invalid={!!error && !committee}
                options={committees
                  .filter((c) => c.level === "district")
                  .slice()
                  .sort((a, b) => a.name.localeCompare(b.name))
                  .map((c) => ({ value: c.name, label: c.name }))}
              />
            </div>
            <div className="space-y-1.5">
              <label className="block pl-1 font-momentum text-xs font-extrabold uppercase tracking-wider text-on-surface-variant">
                Designation
              </label>
              <input type="text" value={designation} onChange={(e) => setDesignation(e.target.value)}
                placeholder="e.g. Unit Secretary"
                className={inputCls} />
            </div>
          </div>

          {error && (
            <p className="text-xs text-error text-center font-medium">{error}</p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-xl bg-primary hover:bg-primary-dark text-on-primary font-momentum text-sm font-bold tracking-wide uppercase py-4 flex items-center justify-center gap-2 transition-colors active:scale-[0.98] shadow-sm disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save & Continue"}
            {!saving && <ArrowRight className="w-4 h-4" />}
          </button>
        </form>
      </main>
    </div>
  )
}