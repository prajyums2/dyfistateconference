"use client"

import { useState, useEffect, useCallback } from "react"
import { useParams, useRouter } from "next/navigation"
import {
  ChevronLeft,
  Gavel,
  LayoutDashboard,
  CalendarDays,
  MapPin,
  Loader2,
  X,
  FilePen,
  AlertCircle,
  CheckCircle2,
} from "lucide-react"
import { useConferenceSSE } from "@/lib/use-conference-sse"

type MotionStatus = "drafted" | "presented" | "amending" | "passed" | "failed"

interface Amendment {
  _id: string
  text: string
  paragraphRef?: string
  status: "pending" | "accepted" | "rejected"
  proposedByCommittee?: string
  createdAt?: string
}

interface Motion {
  _id: string
  title: string
  description: string
  status: MotionStatus
  amendments: Amendment[]
  presentedAt?: string
  resolvedAt?: string
  resultSummary?: string
  createdAt?: string
}

const STATUS_META: Record<MotionStatus, { label: string; cls: string }> = {
  drafted: { label: "Draft", cls: "bg-amber-100 text-amber-800 border-amber-200" },
  presented: { label: "Presented", cls: "bg-blue-100 text-blue-800 border-blue-200" },
  amending: { label: "Amending", cls: "bg-purple-100 text-purple-800 border-purple-200" },
  passed: { label: "Passed", cls: "bg-green-100 text-green-800 border-green-200" },
  failed: { label: "Failed", cls: "bg-red-100 text-red-800 border-red-200" },
}

const AMEND_META: Record<Amendment["status"], { label: string; cls: string }> = {
  pending: { label: "Pending", cls: "bg-amber-100 text-amber-800" },
  accepted: { label: "Accepted", cls: "bg-green-100 text-green-800" },
  rejected: { label: "Rejected", cls: "bg-red-100 text-red-800" },
}

export default function PrameyamPage() {
  const params = useParams()
  const router = useRouter()
  const slug = params.slug as string

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [motions, setMotions] = useState<Motion[]>([])
  const [confId, setConfId] = useState<string | null>(null)
  const [filter, setFilter] = useState<MotionStatus | "all">("all")

  // Modals
  const [showPropose, setShowPropose] = useState(false)
  const [amendFor, setAmendFor] = useState<Motion | null>(null)
  const [mTitle, setMTitle] = useState("")
  const [mDesc, setMDesc] = useState("")
  const [aText, setAText] = useState("")
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState("")
  const [submitted, setSubmitted] = useState<"motion" | "amendment" | null>(null)

  const load = useCallback(async (confIdToUse?: string | null) => {
    const cid = confIdToUse ?? confId
    if (!cid) return
    try {
      const res = await fetch(`/api/motions?conferenceId=${cid}`)
      if (res.ok) {
        const data = await res.json()
        setMotions(Array.isArray(data) ? data : [])
      }
    } catch {
      // quiet — refresh is best-effort
    }
  }, [confId])

  useEffect(() => {
    if (!slug) return
    fetch(`/api/public/conferences/${slug}`)
      .then((r) => r.json())
      .then((conf) => {
        const cid = conf?.conference?._id
        if (!cid) { setError("Conference not found"); return }
        setConfId(cid)
        return fetch(`/api/motions?conferenceId=${cid}`)
      })
      .then((res) => {
        if (!res) return
        if (!res.ok) throw new Error("Failed to load motions")
        return res.json()
      })
      .then((data) => {
        if (data) setMotions(Array.isArray(data) ? data : [])
      })
      .catch(() => setError("Failed to load Prameyam"))
      .finally(() => setLoading(false))
  }, [slug])

  // Auto-refresh motions when the presidium opens/closes amendments, accepts
  // amendments, or finalizes a motion — no manual page reload needed.
  useConferenceSSE(confId, () => load(confId))

  async function submitMotion(e: React.FormEvent) {
    e.preventDefault()
    setFormError("")
    if (!mTitle.trim() || !mDesc.trim()) {
      setFormError("Title and motion text are required")
      return
    }
    setSaving(true)
    const res = await fetch("/api/motions/propose", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ conference: confId, title: mTitle.trim(), description: mDesc.trim() }),
    })
    setSaving(false)
    if (res.ok) {
      setSubmitted("motion")
      setMTitle("")
      setMDesc("")
      load(confId)
      setTimeout(() => { setSubmitted(null); setShowPropose(false) }, 1800)
    } else {
      const d = await res.json().catch(() => ({}))
      setFormError(d.error || "Something went wrong. Please try again.")
    }
  }

  async function submitAmendment(e: React.FormEvent) {
    e.preventDefault()
    setFormError("")
    if (!aText.trim()) {
      setFormError("Amendment text is required")
      return
    }
    if (!amendFor) return
    setSaving(true)
    const res = await fetch(`/api/motions/${amendFor._id}/amend`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: aText.trim() }),
    })
    setSaving(false)
    if (res.ok) {
      setSubmitted("amendment")
      setAText("")
      load(confId)
      setTimeout(() => { setSubmitted(null); setAmendFor(null) }, 1800)
    } else {
      const d = await res.json().catch(() => ({}))
      setFormError(d.error || "Something went wrong. Please try again.")
    }
  }

  const counts = useCounts(motions)
  const visible = filter === "all" ? motions : motions.filter((m) => m.status === filter)

  if (loading) {
    return (
      <div className="min-h-screen bg-surface-dim flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-surface-dim text-on-surface pb-24">
      {/* TopAppBar */}
      <header className="sticky top-0 z-40 bg-surface border-b border-outline-variant shadow-sm px-4 flex items-center justify-between h-16">
        <a href="/dashboard" className="w-10 h-10 flex items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-container-high transition-colors" aria-label="Go back">
          <ChevronLeft className="w-5 h-5" />
        </a>
        <div className="flex flex-col items-center">
          <h1 className="font-momentum text-lg font-extrabold text-tertiary tracking-tight leading-none">Prameyam</h1>
          <span className="text-[10px] text-on-surface-variant uppercase tracking-widest mt-1">Motions & Amendments</span>
        </div>
        <div className="w-10" />
      </header>

      <main className="flex-1 mx-auto w-full max-w-2xl px-4 pt-6 pb-8">
        <div className="flex items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-primary-container text-primary flex items-center justify-center shrink-0">
              <Gavel className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <h1 className="font-momentum text-lg font-extrabold text-tertiary leading-none truncate">Motion Board</h1>
              <p className="text-xs text-on-surface-variant mt-0.5 truncate">{counts.all} motion{counts.all !== 1 ? "s" : ""} this conference</p>
            </div>
          </div>
          <button
            onClick={() => { setFormError(""); setShowPropose(true) }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-primary hover:bg-primary-dark text-on-primary px-3.5 py-2 text-[11px] font-bold uppercase tracking-wider transition-colors active:scale-[0.98] shrink-0"
          >
            <FilePen className="w-3.5 h-3.5" />
            Propose
          </button>
        </div>

        {/* Filter chips */}
        <div className="flex gap-2 overflow-x-auto pb-2 -mx-4 px-4 mb-5">
          <FilterChip active={filter === "all"} onClick={() => setFilter("all")} label="All" count={counts.all} />
          {(Object.keys(STATUS_META) as MotionStatus[]).map((s) => (
            <FilterChip key={s} active={filter === s} onClick={() => setFilter(s)} label={STATUS_META[s].label} count={counts[s]} colorCls={STATUS_META[s].cls} />
          ))}
        </div>

        {error && (
          <div className="rounded-2xl bg-error-container/60 border border-error-container p-4 text-sm text-on-error-container mb-4">{error}</div>
        )}

        {!error && motions.length === 0 && <EmptyState onPropose={() => { setFormError(""); setShowPropose(true) }} />}
        {!error && motions.length > 0 && visible.length === 0 && (
          <div className="flex flex-col items-center py-14 text-center">
            <div className="w-14 h-14 mx-auto rounded-full bg-surface-container flex items-center justify-center mb-4">
              <Gavel className="w-6 h-6 text-on-surface-variant" />
            </div>
            <p className="font-momentum text-sm font-bold text-tertiary">No matches</p>
            <p className="text-sm text-on-surface-variant mt-1">No motions in this status yet.</p>
          </div>
        )}

        {!error && motions.length > 0 && visible.length > 0 && (
          <div className="flex flex-col gap-4">
            {visible.map((m) => {
              const meta = STATUS_META[m.status]
              const openForAmendments = m.status === "amending"
              return (
                <article key={m._id} className="bg-surface rounded-2xl border border-outline-variant shadow-soft overflow-hidden">
                  <div className="p-4">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${meta.cls}`}>
                        {meta.label}
                      </span>
                      <span className="text-[11px] text-on-surface-variant/80">
                        {m.presentedAt ? new Date(m.presentedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : ""}
                      </span>
                    </div>
                    <h2 className="font-momentum text-base font-extrabold text-tertiary leading-tight mb-1.5">{m.title}</h2>
                    <p className="text-sm text-on-surface-variant leading-snug whitespace-pre-wrap mb-3">{m.description}</p>

                    {m.resultSummary && (
                      <p className="text-xs text-on-surface-variant bg-surface-container-low rounded-lg px-3 py-2 mb-3">
                        {m.resultSummary}
                      </p>
                    )}

                    {openForAmendments && (
                      <button
                        onClick={() => { setFormError(""); setAText(""); setAmendFor(m) }}
                        className="w-full inline-flex items-center justify-center gap-2 rounded-xl border-2 border-primary/40 bg-primary-container/40 text-primary px-4 py-2.5 text-xs font-bold uppercase tracking-wider hover:bg-primary-container transition-colors active:scale-[0.98] mb-3"
                      >
                        <FilePen className="w-3.5 h-3.5" />
                        Propose an Amendment
                      </button>
                    )}

                    {m.amendments.length > 0 && (
                      <div className="border-t border-outline-variant pt-3 space-y-2">
                        <p className="font-momentum text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                          {m.amendments.length} Amendment{m.amendments.length !== 1 ? "s" : ""}
                        </p>
                        {m.amendments.map((a) => (
                          <div key={a._id} className="flex items-start gap-2.5">
                            <span className={`mt-1 shrink-0 inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold ${AMEND_META[a.status].cls}`}>
                              {AMEND_META[a.status].label}
                            </span>
                            <div className="min-w-0">
                              <p className="text-sm text-on-surface leading-snug">{a.text}</p>
                              {a.proposedByCommittee && (
                                <p className="text-[11px] text-on-surface-variant/80 mt-0.5">— {a.proposedByCommittee}</p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </main>

      {/* Propose a Motion modal */}
      {showPropose && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-tertiary/50 backdrop-blur-sm">
          <div className="w-full sm:max-w-md bg-surface rounded-t-3xl sm:rounded-3xl shadow-[0_8px_32px_rgba(0,0,0,0.15)] overflow-hidden max-h-[92vh] flex flex-col">
            <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-outline-variant">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-primary-container text-primary flex items-center justify-center">
                  <Gavel className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="font-momentum text-sm font-extrabold text-tertiary leading-none">Propose a Motion</h2>
                  <p className="text-[11px] text-on-surface-variant mt-0.5">Prameyam</p>
                </div>
              </div>
              <button onClick={() => setShowPropose(false)} className="p-2 text-on-surface-variant hover:bg-surface-container rounded-full" aria-label="Close">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-y-auto p-5">
              {submitted === "motion" ? (
                <div className="flex flex-col items-center py-10 text-center">
                  <CheckCircle2 className="w-12 h-12 text-green-600 mb-3" />
                  <p className="font-momentum text-sm font-bold text-tertiary">Motion submitted</p>
                  <p className="text-xs text-on-surface-variant mt-1">It will be reviewed by the presidium.</p>
                </div>
              ) : (
                <form onSubmit={submitMotion} className="space-y-4">
                  {formError && (
                    <div className="flex items-start gap-2 rounded-lg border border-error-container bg-error-container/50 p-3">
                      <AlertCircle className="w-4 h-4 text-error shrink-0 mt-0.5" />
                      <p className="text-xs text-on-error-container font-medium">{formError}</p>
                    </div>
                  )}
                  <div className="space-y-1.5">
                    <label className="block pl-1 font-momentum text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                      Motion Title <span className="text-error">*</span>
                    </label>
                    <input
                      type="text"
                      value={mTitle}
                      onChange={(e) => setMTitle(e.target.value)}
                      placeholder="e.g. This conference resolves to..."
                      className="w-full rounded-xl border border-outline-variant bg-surface-container-low px-4 py-3 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none transition-shadow"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block pl-1 font-momentum text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                      Motion Text <span className="text-error">*</span>
                    </label>
                    <textarea
                      value={mDesc}
                      onChange={(e) => setMDesc(e.target.value)}
                      rows={6}
                      placeholder="Full text of the motion..."
                      className="w-full rounded-xl border border-outline-variant bg-surface-container-low px-4 py-3 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none transition-shadow resize-none"
                    />
                  </div>
                  <p className="text-[11px] text-on-surface-variant/80 pl-1">
                    Your motion will be reviewed by the presidium before it reaches the floor.
                  </p>
                  <button
                    type="submit"
                    disabled={saving}
                    className="w-full rounded-xl bg-primary hover:bg-primary-dark text-on-primary py-3.5 px-6 text-xs font-bold uppercase tracking-widest transition-all active:scale-[0.98] disabled:opacity-60"
                  >
                    {saving ? "Submitting..." : "Submit Motion"}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Propose an Amendment modal */}
      {amendFor && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-tertiary/50 backdrop-blur-sm">
          <div className="w-full sm:max-w-md bg-surface rounded-t-3xl sm:rounded-3xl shadow-[0_8px_32px_rgba(0,0,0,0.15)] overflow-hidden max-h-[92vh] flex flex-col">
            <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-outline-variant">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-primary-container text-primary flex items-center justify-center">
                  <FilePen className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="font-momentum text-sm font-extrabold text-tertiary leading-none">Propose an Amendment</h2>
                  <p className="text-[11px] text-on-surface-variant mt-0.5">Prameyam</p>
                </div>
              </div>
              <button onClick={() => setAmendFor(null)} className="p-2 text-on-surface-variant hover:bg-surface-container rounded-full" aria-label="Close">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-y-auto p-5">
              {submitted === "amendment" ? (
                <div className="flex flex-col items-center py-10 text-center">
                  <CheckCircle2 className="w-12 h-12 text-green-600 mb-3" />
                  <p className="font-momentum text-sm font-bold text-tertiary">Amendment submitted</p>
                  <p className="text-xs text-on-surface-variant mt-1">It awaits presidium approval.</p>
                </div>
              ) : (
                <form onSubmit={submitAmendment} className="space-y-4">
                  <div className="rounded-xl border border-outline-variant bg-surface-container-low p-3.5">
                    <span className="inline-flex items-center rounded-full bg-purple-100 text-purple-800 text-[9px] font-bold uppercase tracking-wider px-2.5 py-1 mb-2">
                      Open for Amendments
                    </span>
                    <p className="font-momentum text-sm font-bold text-tertiary leading-snug">{amendFor.title}</p>
                  </div>

                  {formError && (
                    <div className="flex items-start gap-2 rounded-lg border border-error-container bg-error-container/50 p-3">
                      <AlertCircle className="w-4 h-4 text-error shrink-0 mt-0.5" />
                      <p className="text-xs text-on-error-container font-medium">{formError}</p>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label className="block pl-1 font-momentum text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">
                      Amendment Text <span className="text-error">*</span>
                    </label>
                    <textarea
                      value={aText}
                      onChange={(e) => setAText(e.target.value)}
                      rows={6}
                      placeholder="Suggested change to this motion..."
                      className="w-full rounded-xl border border-outline-variant bg-surface-container-low px-4 py-3 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none transition-shadow resize-none"
                    />
                  </div>
                  <p className="text-[11px] text-on-surface-variant/80 pl-1">
                    Your amendment is recorded with your district committee and awaits presidium approval.
                  </p>
                  <button
                    type="submit"
                    disabled={saving}
                    className="w-full rounded-xl bg-primary hover:bg-primary-dark text-on-primary py-3.5 px-6 text-xs font-bold uppercase tracking-widest transition-all active:scale-[0.98] disabled:opacity-60"
                  >
                    {saving ? "Submitting..." : "Submit Amendment"}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      <BottomNav active="prameyam" slug={slug} />
    </div>
  )
}

function useCounts(motions: Motion[]) {
  const counts: Record<MotionStatus | "all", number> = { all: motions.length, drafted: 0, presented: 0, amending: 0, passed: 0, failed: 0 }
  for (const m of motions) counts[m.status] = (counts[m.status] || 0) + 1
  return counts
}

function EmptyState({ onPropose }: { onPropose: () => void }) {
  return (
    <div className="flex flex-col items-center py-16 text-center">
      <div className="w-16 h-16 rounded-full bg-surface-container flex items-center justify-center mb-4">
        <Gavel className="w-7 h-7 text-on-surface-variant" />
      </div>
      <p className="font-momentum text-base font-extrabold text-tertiary">No motions yet</p>
      <p className="text-sm text-on-surface-variant mt-1 mb-6">Resolutions presented on the floor will appear here. Be the first to propose one.</p>
      <button
        onClick={onPropose}
        className="inline-flex items-center gap-2 rounded-xl bg-primary hover:bg-primary-dark text-on-primary px-6 py-3 text-xs font-bold uppercase tracking-wider transition-colors"
      >
        <FilePen className="w-3.5 h-3.5" />
        Propose a Motion
      </button>
    </div>
  )
}

function FilterChip({
  active,
  onClick,
  label,
  count,
  colorCls,
}: {
  active: boolean
  onClick: () => void
  label: string
  count: number
  colorCls?: string
}) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all ${
        active
          ? "bg-primary text-on-primary shadow-sm"
          : colorCls || "bg-surface border border-outline-variant text-on-surface-variant hover:border-primary/40"
      }`}
    >
      {label}
      <span className={`text-[10px] font-semibold opacity-80`}>{count}</span>
    </button>
  )
}

function BottomNav({ active, slug }: { active: "dashboard" | "agenda" | "prameyam" | "venue"; slug: string }) {
  const base = `/conference/${slug}`
  const items = [
    { key: "dashboard" as const, icon: LayoutDashboard, label: "Dashboard", href: "/dashboard" },
    { key: "agenda" as const, icon: CalendarDays, label: "Agenda", href: `${base}/agenda` },
    { key: "prameyam" as const, icon: Gavel, label: "Prameyam", href: `${base}/prameyam` },
    { key: "venue" as const, icon: MapPin, label: "Venue", href: `${base}/venue` },
  ]
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 flex justify-around items-center bg-surface px-2 py-3 border-t border-outline-variant shadow-nav max-w-2xl mx-auto">
      {items.map((item) => {
        const isActive = item.key === active
        return (
          <a
            key={item.key}
            href={item.href}
            className={`flex flex-col items-center justify-center px-3 py-1 rounded-xl transition-all active:scale-90 ${
              isActive ? "text-primary bg-primary-container" : "text-on-surface-variant hover:text-primary"
            }`}
          >
            <item.icon className={`w-5 h-5 mb-0.5 ${isActive ? "fill-current" : ""}`} />
            <span className="font-momentum text-[10px] uppercase tracking-widest font-bold">{item.label}</span>
          </a>
        )
      })}
    </nav>
  )
}
