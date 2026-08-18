"use client"

import { useState, useEffect, useCallback } from "react"
import { useParams } from "next/navigation"
import { ChevronLeft, Calendar, LayoutDashboard, CalendarDays, MapPin, User, Loader2 } from "lucide-react"
import { useConferenceSSE } from "@/lib/use-conference-sse"

const BLOCK_TYPES: Record<string, { label: string; cls: string }> = {
  introduction: { label: "Introduction", cls: "bg-surface-container-highest text-on-surface-variant" },
  report_to_delegates: { label: "Report to Delegates", cls: "bg-primary-container text-on-primary-container" },
  committee_report: { label: "Committee Report", cls: "bg-surface-container-highest text-on-surface-variant" },
  discussion: { label: "Discussion", cls: "bg-primary-container text-on-primary-container" },
  prameyam_slot: { label: "Prameyam (Motion)", cls: "bg-primary text-on-primary" },
  committee_proposal: { label: "Committee Proposal", cls: "bg-surface-container-highest text-on-surface-variant" },
  break: { label: "Break", cls: "bg-surface-container text-on-surface-variant" },
  closing: { label: "Closing", cls: "bg-primary-container text-on-primary-container" },
  custom: { label: "Custom", cls: "bg-surface-container text-on-surface-variant" },
}

interface AgendaItem {
  _id: string
  day: number
  type: string
  title: string
  description?: string
  speaker?: string
  location?: string
  startTime: string
  endTime: string
  actualStartTime?: string | null
  actualEndTime?: string | null
}

function formatTime(d: Date | string) {
  return new Date(d).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })
}

export default function ConferenceAgendaPage() {
  const params = useParams()
  const slug = params.slug as string

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [conferenceTitle, setConferenceTitle] = useState("")
  const [items, setItems] = useState<AgendaItem[]>([])
  const [confId, setConfId] = useState<string | null>(null)

  const load = useCallback(async (cid: string | null) => {
    if (!cid) return
    try {
      const res = await fetch(`/api/agenda?conferenceId=${cid}`)
      if (res.ok) {
        const data = await res.json()
        setItems(Array.isArray(data) ? data : [])
      }
    } catch {
      // quiet — refresh is best-effort
    }
  }, [])

  useEffect(() => {
    if (!slug) return
    fetch(`/api/public/conferences/${slug}`)
      .then((r) => r.json())
      .then((conf) => {
        const cid = conf?.conference?._id
        if (!cid) { setError("Conference not found"); return }
        setConfId(cid)
        setConferenceTitle(conf?.conference?.title || "")
        return fetch(`/api/agenda?conferenceId=${cid}`)
      })
      .then((res) => {
        if (!res) return
        if (!res.ok) throw new Error("Failed to load agenda")
        return res.json()
      })
      .then((data) => {
        if (data) setItems(Array.isArray(data) ? data : [])
      })
      .catch(() => setError("Failed to load agenda"))
      .finally(() => setLoading(false))
  }, [slug])

  // Auto-refresh — stage control marks items live/done from the admin side and
  // this page updates on its own.
  useConferenceSSE(confId, () => load(confId))

  const sorted = [...items].sort((a, b) => a.day - b.day || new Date(a.startTime).getTime() - new Date(b.startTime).getTime())
  const days = [...new Set(sorted.map((i) => i.day))].sort((a, b) => a - b)
  const typeMeta = (t: string) => BLOCK_TYPES[t] || BLOCK_TYPES.custom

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
          <h1 className="font-momentum text-lg font-extrabold text-tertiary tracking-tight leading-none">Agenda</h1>
          <span className="text-[10px] text-on-surface-variant uppercase tracking-widest mt-1">Delegate Portal</span>
        </div>
        <div className="w-10" />
      </header>

      <main className="max-w-2xl mx-auto px-4 pb-8">
        <div className="flex items-center gap-2.5 mb-5 pt-6">
          <div className="w-9 h-9 rounded-xl bg-primary-container text-primary flex items-center justify-center">
            <Calendar className="w-4.5 h-4.5" />
          </div>
          <div>
            <h1 className="font-momentum text-lg font-extrabold text-tertiary leading-none">Conference Schedule</h1>
            <p className="text-xs text-on-surface-variant mt-0.5">{conferenceTitle}</p>
          </div>
        </div>

        {error && (
          <div className="rounded-2xl bg-error-container/60 border border-error-container p-4 text-sm text-on-error-container mb-4">{error}</div>
        )}

        {days.length === 0 && (
          <div className="text-center py-16">
            <div className="w-14 h-14 mx-auto rounded-full bg-surface-container flex items-center justify-center mb-4">
              <CalendarDays className="w-6 h-6 text-on-surface-variant" />
            </div>
            <p className="font-momentum text-sm font-bold text-tertiary">Schedule not published</p>
            <p className="text-sm text-on-surface-variant mt-1">The programme schedule has not been published yet.</p>
          </div>
        )}

        <div className="space-y-8">
          {days.map((dayNum) => {
            const dayItems = sorted.filter((i) => i.day === dayNum)
            const dayDate = dayItems[0]?.startTime
            return (
              <section key={dayNum}>
                <div className="flex items-center gap-2 mb-4">
                  <span className="font-momentum text-[11px] font-extrabold uppercase tracking-widest text-primary">
                    Day {dayNum}
                  </span>
                  {dayDate && (
                    <span className="text-xs text-on-surface-variant">
                      {new Date(dayDate).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}
                    </span>
                  )}
                </div>

                <div className="relative pl-6">
                  <div className="absolute left-[5px] top-2 bottom-2 w-[2px] bg-outline-variant z-0" />
                  <div className="space-y-5 relative z-10">
                    {dayItems.map((item) => {
                      const meta = typeMeta(item.type)
                      const isLive = item.actualStartTime && !item.actualEndTime
                      const isDone = !!item.actualEndTime
                      return (
                        <div className="flex items-start gap-4" key={String(item._id)}>
                          <div
                            className={`w-2.5 h-2.5 rounded-full ${isLive ? "bg-primary shadow-[0_0_0_4px_rgba(230,46,46,0.12)]" : isDone ? "bg-green-500" : "bg-outline"} border-2 border-surface mt-1.5 flex-shrink-0 -ml-6`}
                          />
                          <div className="w-full">
                            <div className="flex items-center justify-between gap-2 mb-1.5">
                              <p className={`font-mono text-xs font-semibold ${isLive ? "text-primary" : "text-on-surface-variant"} flex items-center gap-2`}>
                                {formatTime(item.startTime)}
                                {(isLive || isDone) && (
                                  <span className={`text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded font-bold ${isLive ? "bg-primary/10 text-primary animate-pulse" : "bg-green-100 text-green-700"}`}>
                                    {isLive ? "● Live" : "✓ Done"}
                                  </span>
                                )}
                              </p>
                              <span className="text-[10px] text-on-surface-variant">
                                {Math.round((new Date(item.endTime).getTime() - new Date(item.startTime).getTime()) / 60000)} min
                              </span>
                            </div>

                            <div className={`rounded-xl border border-outline-variant shadow-soft p-4 bg-surface transition-colors ${
                              isLive ? "border-l-4 border-l-primary bg-primary-container/20" : "hover:border-primary/50"
                            }`}>
                              <div className="flex items-start justify-between gap-2 mb-2">
                                <h3 className="font-momentum text-[15px] font-bold text-tertiary leading-tight">{item.title}</h3>
                                <span className={`font-momentum text-[9px] font-bold uppercase tracking-wider px-2 py-1 rounded whitespace-nowrap ${meta.cls}`}>
                                  {meta.label}
                                </span>
                              </div>
                              {item.description && (
                                <p className="text-sm text-on-surface-variant leading-snug mb-2">{item.description}</p>
                              )}
                              {(item.speaker || item.location) && (
                                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-on-surface-variant mt-2">
                                  {item.speaker && <span className="flex items-center gap-1"><span className="text-[10px]">🎤</span>{item.speaker}</span>}
                                  {item.location && <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{item.location}</span>}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              </section>
            )
          })}
        </div>
      </main>

      <BottomNav active="agenda" slug={slug} />
    </div>
  )
}

function BottomNav({ active, slug }: { active: "dashboard" | "agenda" | "venue" | "profile"; slug: string }) {
  const base = `/conference/${slug}`
  const items = [
    { key: "dashboard" as const, icon: LayoutDashboard, label: "Dashboard", href: "/dashboard" },
    { key: "agenda" as const, icon: CalendarDays, label: "Agenda", href: `${base}/agenda` },
    { key: "venue" as const, icon: MapPin, label: "Venue", href: `${base}/venue` },
    { key: "profile" as const, icon: User, label: "Profile", href: "/dashboard/profile" },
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
