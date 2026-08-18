"use client"

import { useState, useEffect, useCallback } from "react"
import { useParams } from "next/navigation"
import { ChevronLeft, Bell, Pin, LayoutDashboard, CalendarDays, MapPin, Loader2 } from "lucide-react"
import { useConferenceSSE } from "@/lib/use-conference-sse"

interface Notice {
  _id: string
  title: string
  body: string
  important: boolean
  pinned: boolean
  createdAt: string
}

export default function ConferenceNoticesPublicPage() {
  const params = useParams()
  const slug = params.slug as string

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [notices, setNotices] = useState<Notice[]>([])
  const [confId, setConfId] = useState<string | null>(null)

  const load = useCallback(async (cid: string | null) => {
    if (!cid) return
    try {
      const res = await fetch(`/api/conferences/${cid}/notices`)
      if (res.ok) {
        const data = await res.json()
        setNotices(Array.isArray(data) ? data : [])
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
        return fetch(`/api/conferences/${cid}/notices`)
      })
      .then((res) => {
        if (!res) return
        if (!res.ok) throw new Error("Failed to load notices")
        return res.json()
      })
      .then((data) => {
        if (data) setNotices(Array.isArray(data) ? data : [])
      })
      .catch(() => setError("Failed to load notices"))
      .finally(() => setLoading(false))
  }, [slug])

  // Auto-refresh notices when the administration publishes or edits one.
  useConferenceSSE(confId, () => load(confId))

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
        <h1 className="font-momentum text-lg font-extrabold text-tertiary tracking-tight">Notices</h1>
        <div className="w-10" />
      </header>

      <main className="max-w-2xl mx-auto px-4 pt-6 pb-8">
        <div className="mb-6">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-primary-container text-primary flex items-center justify-center">
              <Bell className="w-4.5 h-4.5" />
            </div>
            <div>
              <h1 className="font-momentum text-lg font-extrabold text-tertiary leading-none">Notice Board</h1>
              <p className="text-xs text-on-surface-variant mt-0.5">Updates appear automatically as they are published.</p>
            </div>
          </div>
        </div>

        {error && (
          <div className="rounded-2xl bg-error-container/60 border border-error-container p-4 text-sm text-on-error-container mb-4">{error}</div>
        )}

        {notices.length === 0 && (
          <div className="text-center py-16">
            <div className="w-14 h-14 mx-auto rounded-full bg-surface-container flex items-center justify-center mb-4">
              <Bell className="w-6 h-6 text-on-surface-variant" />
            </div>
            <p className="font-momentum text-sm font-bold text-tertiary">No notices yet</p>
            <p className="text-sm text-on-surface-variant mt-1">Announcements will appear here.</p>
          </div>
        )}

        <div className="flex flex-col gap-4">
          {notices.map((n) => {
            const isPinned = !!n.pinned
            const isImportant = !!n.important
            const isUnread = isImportant || isPinned
            return (
              <article
                key={String(n._id)}
                className={`relative rounded-xl p-4 shadow-soft transition-transform active:scale-[0.98] ${
                  isPinned
                    ? "bg-primary-container border-l-4 border-l-primary"
                    : "bg-surface border border-outline-variant"
                }`}
              >
                {isUnread && !isPinned && <div className="absolute left-3 top-5 w-2 h-2 rounded-full bg-primary" />}
                <div className={`flex items-center justify-between mb-3 ${isUnread && !isPinned ? "pl-4" : ""}`}>
                  <div className="flex items-center gap-2">
                    {isPinned && (
                      <span className="flex items-center gap-1">
                        <Pin className={`w-4 h-4 ${isPinned ? "text-primary" : "text-on-surface-variant"}`} />
                        <span className="font-momentum text-[10px] font-bold text-primary tracking-[0.08em] uppercase bg-surface/60 px-2 py-0.5 rounded">
                          Pinned
                        </span>
                      </span>
                    )}
                    {isImportant && (
                      <span className="font-momentum text-[10px] font-bold text-on-primary-container tracking-[0.08em] uppercase bg-primary/10 px-2 py-0.5 rounded">
                        Important
                      </span>
                    )}
                    {!isPinned && !isImportant && (
                      <span className="font-momentum text-[10px] font-bold text-tertiary tracking-[0.08em] uppercase bg-surface-container-high px-2 py-0.5 rounded">
                        Notice
                      </span>
                    )}
                  </div>
                  <span className="font-body text-[11px] text-on-surface-variant/80 font-medium">
                    {new Date(n.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                  </span>
                </div>

                <div className={isUnread && !isPinned ? "pl-4" : ""}>
                  <h2 className={`font-momentum text-base font-bold leading-tight mb-2 uppercase ${
                    isPinned ? "text-on-primary-container" : "text-on-surface"
                  }`}>
                    {n.title}
                  </h2>
                  <p className={`text-sm leading-snug whitespace-pre-wrap ${
                    isPinned ? "text-on-primary-container/90" : "text-on-surface-variant"
                  }`}>
                    {n.body}
                  </p>
                </div>
              </article>
            )
          })}
        </div>
      </main>

      <BottomNav active="notices" slug={slug} />
    </div>
  )
}

function BottomNav({ active, slug }: { active: "dashboard" | "agenda" | "venue" | "notices"; slug: string }) {
  const base = `/conference/${slug}`
  const items = [
    { key: "dashboard" as const, icon: LayoutDashboard, label: "Dashboard", href: "/dashboard" },
    { key: "agenda" as const, icon: CalendarDays, label: "Agenda", href: `${base}/agenda` },
    { key: "notices" as const, icon: Bell, label: "Notices", href: `${base}/notices` },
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
