"use client"

import { useState, useEffect, useMemo } from "react"
import { useRouter } from "next/navigation"
import { signOut } from "next-auth/react"
import { motion, AnimatePresence } from "framer-motion"
import { useConferenceSSE } from "@/lib/use-conference-sse"
import { splitTitle } from "@/lib/title-utils"
import {
  FileText,
  MapPin,
  Clock,
  ChevronRight,
  AlertCircle,
  Download,
  Calendar,
  RefreshCw,
  LogOut,
  CheckCircle2,
  X,
  LayoutDashboard,
  CalendarDays,
  User,
  Gavel,
} from "lucide-react"

interface DelegateProfile {
  name: string
  delegateId: string
  district: string
  unit?: string
  designation?: string
  qrCodeUrl?: string
  credentialStatus: "not_started" | "pending" | "approved" | "rejected"
  isCheckedIn: boolean
  conferenceName: string
  conferenceSlug: string
  conferenceId: string
  conferenceStartDate?: string
  conferenceEndDate?: string
  unreadNoticesCount?: number
}

interface AgendaItem {
  _id: string
  title: string
  startTime: string
  endTime: string
  location?: string
  actualStartTime?: string | null
  actualEndTime?: string | null
}

const LOGO = "/739855454_1494762846024297_5690446040291900008_n.jpeg"

function formatTime(d: string | Date) {
  return new Date(d).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })
}

export default function DelegateDashboard() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [profile, setProfile] = useState<DelegateProfile | null>(null)
  const [showIDModal, setShowIDModal] = useState(false)
  const [agenda, setAgenda] = useState<AgendaItem[]>([])
  const [motionCount, setMotionCount] = useState(0)

  useEffect(() => {
    loadDashboardData()
  }, [])

  // Auto-refresh dynamic data (agenda, motions, notices, stage) via SSE.
  const liveConferenceId = profile?.conferenceId || null
  useConferenceSSE(liveConferenceId, () => {
    if (!liveConferenceId) return
    fetchAgenda(liveConferenceId)
    fetchMotions(liveConferenceId)
  })

  async function loadDashboardData() {
    try {
      setRefreshing(true)
      const res = await fetch("/api/delegate/dashboard")
      if (res.status === 401) {
        router.push("/login")
        return
      }
      if (res.ok) {
        const data = await res.json()
        setProfile(data.profile)
        if (data.profile?.conferenceId) {
          fetchAgenda(data.profile.conferenceId)
          fetchMotions(data.profile.conferenceId)
        }
      }
    } catch (e) {
      console.error("Failed to load dashboard data", e)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  async function fetchAgenda(conferenceId: string) {
    try {
      const res = await fetch(`/api/agenda?conferenceId=${conferenceId}`)
      if (res.ok) {
        const items = await res.json()
        setAgenda(Array.isArray(items) ? items : [])
      }
    } catch {
      // quiet — schedule widget is optional
    }
  }

  async function fetchMotions(conferenceId: string) {
    try {
      const res = await fetch(`/api/motions?conferenceId=${conferenceId}`)
      if (res.ok) {
        const items = await res.json()
        setMotionCount(Array.isArray(items) ? items.length : 0)
      }
    } catch {
      // quiet — count is decorative
    }
  }

  // Today's schedule: match items whose startTime falls on today's calendar date.
  const todaySchedule = useMemo(() => {
    const today = new Date()
    const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime()
    const endOfDay = startOfDay + 24 * 60 * 60 * 1000
    return agenda
      .filter((i) => {
        const t = new Date(i.startTime).getTime()
        return t >= startOfDay && t < endOfDay
      })
      .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())
      .slice(0, 5)
  }, [agenda])

  // Live agenda — the session that is happening right now (either officially
  // started or within its scheduled window). The home screen shows only this,
  // since the full schedule lives on the Agenda page.
  const liveNow = useMemo(() => {
    const now = Date.now()
    return todaySchedule.find((i) => {
      const start = new Date(i.startTime).getTime()
      const end = i.endTime ? new Date(i.endTime).getTime() : 0
      return (i.actualStartTime && !i.actualEndTime) || (!i.actualStartTime && start <= now && now < end)
    })
  }, [todaySchedule])
  const nextUp = useMemo(() => {
    const now = Date.now()
    return todaySchedule.find((i) => i !== liveNow && new Date(i.startTime).getTime() > now)
  }, [todaySchedule, liveNow])

  if (loading) {
    return (
      <div className="min-h-screen bg-surface-dim flex flex-col items-center justify-center p-4">
        <img src={LOGO} alt="DYFI" className="h-12 w-auto object-contain mb-4 animate-pulse" />
        <p className="text-on-surface-variant uppercase tracking-widest text-xs">Loading dashboard...</p>
      </div>
    )
  }

  const isApproved = profile?.credentialStatus === "approved"
  const isPending = profile?.credentialStatus === "pending"
  const needsCredentials = profile?.credentialStatus === "not_started" || profile?.credentialStatus === "rejected"

  const [heroFirst, heroRest] = splitTitle(profile?.conferenceName || "DYFI Conference")

  const heroDates = profile?.conferenceStartDate && profile?.conferenceEndDate
    ? (() => {
        const s = new Date(profile.conferenceStartDate)
        const e = new Date(profile.conferenceEndDate)
        const sd = s.getDate()
        const ed = e.getDate()
        if (s.getMonth() === e.getMonth() && s.getFullYear() === e.getFullYear()) {
          return `${s.toLocaleDateString("en-IN", { month: "long" })} ${sd} · ${ed} · ${e.getFullYear()}`
        }
        return `${s.toLocaleDateString("en-IN", { month: "long", day: "numeric" })} · ${e.toLocaleDateString("en-IN", { month: "short", day: "numeric", year: "numeric" })}`
      })()
    : "Dates to be announced"

  return (
    <div className="min-h-screen bg-surface-dim text-on-surface pb-28">
      {/* Top Bar Header */}
      <header className="sticky top-0 z-40 bg-surface border-b border-outline-variant shadow-sm px-4 py-3.5">
        <div className="max-w-xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src={LOGO} alt="DYFI" className="h-10 w-auto object-contain" />
            <div className="flex flex-col">
              <p className="text-[10px] uppercase tracking-widest text-primary font-bold leading-none mb-1">DYFI Conference</p>
              <h1 className="font-momentum text-sm font-extrabold text-tertiary leading-tight truncate max-w-[160px]">
                {profile?.name}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {profile && (
              <span className="relative flex items-center justify-center w-6 h-6">
                <span
                  className={`absolute w-3 h-3 rounded-full ${profile.isCheckedIn ? "bg-green-500" : "bg-primary"} ${profile.isCheckedIn ? "animate-ping opacity-75" : ""}`}
                />
                <span
                  className={`relative w-2 h-2 rounded-full border-2 border-surface ${profile.isCheckedIn ? "bg-green-500" : "bg-primary"}`}
                  title={profile.isCheckedIn ? "Checked In" : "Not Checked In"}
                />
              </span>
            )}
            <button
              onClick={loadDashboardData}
              disabled={refreshing}
              className="p-2 text-on-surface-variant hover:bg-surface-container-high transition-colors rounded-full"
              title="Refresh"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin text-primary" : ""}`} />
            </button>
            <button
              onClick={() => signOut({ callbackUrl: "/" })}
              className="p-2 text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors rounded-full"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-xl mx-auto px-4 pt-6 flex flex-col gap-6 pb-6">
        {/* Hero */}
        <section className="flex flex-col items-center text-center mt-2">
          <h1 className="font-momentum leading-none flex flex-col">
            <span className="text-primary text-[32px] font-black tracking-tight">{heroFirst.toUpperCase()}</span>
            <span className="text-tertiary text-[28px] font-extrabold mt-1 tracking-tight">{(heroRest || "CONFERENCE").toUpperCase()}</span>
          </h1>
          <div className="w-12 h-1 bg-primary rounded-full mt-4 mb-3" />
          <span className="font-momentum text-xs font-bold uppercase tracking-[0.08em] text-on-surface-variant">
            {heroDates}
          </span>
        </section>

        {/* Urgent Banner */}
        {needsCredentials && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-primary-container rounded-2xl p-4 border border-primary/20 shadow-soft relative overflow-hidden flex flex-col items-start gap-3"
          >
            <div className="absolute -right-6 -top-6 w-24 h-24 bg-primary/10 rounded-full blur-xl" />
            <div className="flex items-center gap-2 text-on-primary-container">
              <AlertCircle className="w-5 h-5" />
              <h2 className="font-momentum text-sm font-bold tracking-tight uppercase">Complete your credential form</h2>
            </div>
            <p className="text-xs text-on-primary-container/80 leading-relaxed max-w-[95%]">
              You must fill out your delegate credentials before attending the inauguration session.
            </p>
            <button
              onClick={() => router.push(`/conference/${profile?.conferenceSlug}/credentials`)}
              className="inline-flex items-center gap-2 bg-primary hover:bg-primary-dark text-on-primary text-xs uppercase tracking-wider font-bold py-2.5 px-4 rounded-xl shadow-sm transition-all active:scale-95 self-start"
            >
              Fill Credentials
              <ChevronRight className="w-4 h-4" />
            </button>
          </motion.div>
        )}

        {isPending && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-surface rounded-2xl border border-outline-variant shadow-soft p-4 flex items-center gap-3.5"
          >
            <div className="w-10 h-10 bg-surface-container rounded-xl flex items-center justify-center text-primary flex-shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-momentum text-sm font-extrabold text-tertiary uppercase">Credentials under review</h2>
              <p className="text-xs text-on-surface-variant mt-0.5">
                Your credential details are being reviewed by the committee.
              </p>
            </div>
          </motion.div>
        )}

        {/* Delegate Pass Card */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="bg-surface rounded-2xl p-5 border border-outline-variant shadow-soft relative overflow-hidden"
        >
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary to-primary-fixed-dim" />
          <div className="flex items-start justify-between mb-5">
            <span className="font-momentum text-xs font-extrabold uppercase tracking-[0.08em] text-on-surface-variant">
              Delegate Pass
            </span>
            <span className="font-mono text-sm font-bold text-primary bg-primary/10 px-2 py-1 rounded">
              {profile?.delegateId || "—"}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-y-4 gap-x-2 mb-6">
            <div className="flex flex-col">
              <span className="text-[10px] uppercase tracking-wider text-outline mb-1">District</span>
              <span className="text-sm font-medium text-tertiary">{profile?.district || "—"}</span>
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] uppercase tracking-wider text-outline mb-1">Designation</span>
              <span className="text-sm font-medium text-tertiary">{profile?.designation || "Delegate"}</span>
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] uppercase tracking-wider text-outline mb-1">Chapter</span>
              <span className="text-sm font-medium text-tertiary">{profile?.unit || "State"}</span>
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] uppercase tracking-wider text-outline mb-1">Status</span>
              <div className="flex items-center gap-1 text-green-600">
                <CheckCircle2 className="w-4 h-4" />
                <span className="text-sm font-medium">{profile?.isCheckedIn ? "Verified" : "Registered"}</span>
              </div>
            </div>
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => setShowIDModal(true)}
              className="flex-1 bg-primary hover:bg-primary-dark text-on-primary text-xs uppercase tracking-wider font-bold py-2.5 rounded-xl shadow-sm flex items-center justify-center gap-2 transition-all active:scale-95"
            >
              Digital ID Card
            </button>
            <button
              onClick={() => {
                if (profile?.qrCodeUrl) {
                  const a = document.createElement("a")
                  a.href = profile.qrCodeUrl
                  a.download = `dyfi-id-${profile.delegateId}.png`
                  a.click()
                } else {
                  setShowIDModal(true)
                }
              }}
              className="w-10 h-10 border border-outline-variant bg-surface rounded-xl flex items-center justify-center text-on-surface-variant hover:bg-surface-container hover:text-primary transition-colors active:scale-95"
              title="Download ID Card"
            >
              <Download className="w-5 h-5" />
            </button>
          </div>
        </motion.div>

        {/* Action Grid */}
        <div className="grid grid-cols-2 gap-3">
          <ActionCard
            icon={FileText}
            title="Credentials"
            desc="Submit forms"
            href={`/conference/${profile?.conferenceSlug}/credentials`}
          />
          <ActionCard
            icon={Calendar}
            title="Agenda"
            desc="Full schedule"
            href={`/conference/${profile?.conferenceSlug}/agenda`}
          />
          <ActionCard
            variant="primary"
            icon={Gavel}
            title="Prameyam"
            desc="Motions & Amendments"
            href={`/conference/${profile?.conferenceSlug}/prameyam`}
            badge={motionCount}
          />
          <ActionCard
            icon={MapPin}
            title="Venue"
            desc="Map & Facilities"
            href={`/conference/${profile?.conferenceSlug}/venue`}
          />
        </div>

        {/* Live Agenda */}
        <section className="flex flex-col gap-3">
          <h3 className="font-momentum text-sm font-extrabold text-tertiary uppercase tracking-wider px-1">
            Live Agenda
          </h3>
          {liveNow ? (
            <div className="bg-surface rounded-2xl border border-primary/30 shadow-soft overflow-hidden border-l-4 border-l-primary">
              <div className="flex items-center gap-2 px-4 pt-3">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 text-primary text-[10px] font-bold uppercase tracking-wider px-2.5 py-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                  Live Now
                </span>
                <span className="text-[11px] text-on-surface-variant font-medium">
                  {formatTime(liveNow.startTime)} – {liveNow.endTime ? formatTime(liveNow.endTime) : ""}
                </span>
              </div>
              <div className="p-4 pt-3">
                <h4 className="font-momentum text-base font-extrabold text-tertiary leading-tight">{liveNow.title}</h4>
                {liveNow.location && (
                  <div className="flex items-center gap-1.5 text-on-surface-variant mt-1.5">
                    <MapPin className="w-3.5 h-3.5 text-primary" />
                    <span className="text-xs">{liveNow.location}</span>
                  </div>
                )}
              </div>
            </div>
          ) : nextUp ? (
            <div className="bg-surface rounded-2xl border border-outline-variant shadow-soft overflow-hidden">
              <div className="flex items-center gap-2 px-4 pt-3">
                <span className="inline-flex items-center rounded-full bg-surface-container text-on-surface-variant text-[10px] font-bold uppercase tracking-wider px-2.5 py-1">
                  Next Up
                </span>
                <span className="text-[11px] text-on-surface-variant font-medium">
                  {formatTime(nextUp.startTime)} – {nextUp.endTime ? formatTime(nextUp.endTime) : ""}
                </span>
              </div>
              <div className="p-4 pt-3">
                <h4 className="font-momentum text-base font-extrabold text-tertiary leading-tight">{nextUp.title}</h4>
                {nextUp.location && (
                  <div className="flex items-center gap-1.5 text-on-surface-variant mt-1.5">
                    <MapPin className="w-3.5 h-3.5" />
                    <span className="text-xs">{nextUp.location}</span>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-surface rounded-2xl border border-outline-variant shadow-soft p-5 text-sm text-on-surface-variant">
              No session happening right now. Check the Agenda page for the full programme.
            </div>
          )}
        </section>
      </main>

      {/* Digital ID Card Modal */}
      <AnimatePresence>
        {showIDModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-tertiary/60 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.92, opacity: 0, translateY: 10 }}
              animate={{ scale: 1, opacity: 1, translateY: 0 }}
              exit={{ scale: 0.92, opacity: 0, translateY: 10 }}
              transition={{ type: "spring", stiffness: 300, damping: 28 }}
              className="w-full max-w-[340px] bg-surface rounded-3xl overflow-hidden shadow-[0_8px_32px_rgba(0,0,0,0.15)] relative"
            >
              <button
                onClick={() => setShowIDModal(false)}
                className="absolute top-3 right-3 z-20 w-8 h-8 flex items-center justify-center rounded-full bg-tertiary/20 text-surface hover:bg-tertiary/40 transition-colors backdrop-blur-md"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>

              {/* Header band */}
              <div className="bg-primary pt-6 pb-12 px-5 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-xl -translate-y-1/2 translate-x-1/2" />
                <div className="relative z-10 flex items-center justify-between w-full">
                  <div className="w-14 h-14 bg-surface rounded-full p-1 shadow-sm border-2 border-surface flex items-center justify-center overflow-hidden">
                    <img src={LOGO} alt="DYFI" className="w-full h-full object-cover" />
                  </div>
                  <div className="text-right flex flex-col items-end">
                    <span className="text-[11px] font-bold tracking-[0.1em] text-on-primary/90 uppercase">Delegate</span>
                    <span className="font-momentum text-[13px] font-black text-on-primary leading-tight mt-0.5 uppercase max-w-[150px]">
                      DYFI 16th State Conference
                    </span>
                  </div>
                </div>
              </div>

              {/* Card body */}
              <div className="bg-surface px-5 pb-6 pt-0 relative flex flex-col items-center text-center">
                <div className="w-24 h-24 bg-primary text-on-primary flex items-center justify-center rounded-2xl shadow-[0_4px_12px_rgba(230,46,46,0.3)] border-4 border-surface -mt-12 relative z-10 font-momentum text-4xl font-black">
                  {profile?.name?.charAt(0)?.toUpperCase() || "D"}
                </div>

                <div className="mt-4 mb-5 w-full">
                  <h2 className="font-momentum text-2xl font-black text-tertiary tracking-tight uppercase truncate">
                    {profile?.name}
                  </h2>
                  <div className="inline-block mt-1 px-3 py-1 bg-surface-container-low rounded border border-outline-variant">
                    <span className="text-sm font-bold text-primary tracking-[0.05em] uppercase font-mono">
                      {profile?.delegateId || "—"}
                    </span>
                  </div>
                </div>

                <div className="w-full bg-surface-container-low rounded-xl p-4 border border-outline-variant mb-5 shadow-sm">
                  <div className="grid grid-cols-2 gap-y-3 gap-x-4 text-left">
                    <Field label="Name" value={profile?.name || "—"} />
                    <Field label="Delegate ID" value={profile?.delegateId || "—"} mono />
                    <Field label="District" value={profile?.district || "—"} />
                    <Field label="Designation" value={profile?.designation || "Delegate"} />
                  </div>
                </div>

                <div className="w-full flex items-center justify-between pt-4 border-t border-outline-variant/60">
                  <p className="text-left text-[10px] font-medium text-on-surface-variant uppercase leading-tight max-w-[60%]">
                    {profile?.conferenceName || "DYFI Conference"}
                  </p>
                  <div className="flex items-center gap-1 bg-[#f0fdf4] border border-[#bbf7d0] px-2 py-1 rounded-full shadow-sm">
                    <CheckCircle2 className="w-3.5 h-3.5 text-green-600" />
                    <span className="text-[10px] font-bold tracking-[0.05em] text-[#166534] uppercase">Verified</span>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Bottom Nav */}
      <BottomNav active="dashboard" slug={profile?.conferenceSlug} />
    </div>
  )
}

function Field({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex flex-col min-w-0">
      <span className="text-[11px] font-bold tracking-[0.08em] text-on-surface-variant uppercase">{label}</span>
      <span className={`text-sm font-bold text-tertiary uppercase truncate mt-0.5 ${mono ? "font-mono" : ""}`}>
        {value}
      </span>
    </div>
  )
}

function ActionCard({
  icon: Icon,
  title,
  desc,
  href,
  badge = 0,
  variant = "default",
}: {
  icon: React.ComponentType<{ className?: string }>
  title: string
  desc: string
  href: string
  badge?: number
  variant?: "default" | "primary"
}) {
  const router = useRouter()
  const isPrimary = variant === "primary"
  return (
    <button
      onClick={() => router.push(href)}
      className={`rounded-2xl p-4 border shadow-soft flex flex-col items-start gap-3 hover:border-primary/50 transition-colors text-left active:scale-[0.98] ${
        isPrimary
          ? "bg-primary-container border-primary/20"
          : "bg-surface border-outline-variant"
      }`}
    >
      <div
        className={`w-10 h-10 rounded-xl flex items-center justify-center relative ${
          isPrimary ? "bg-primary text-on-primary shadow-sm" : "bg-surface-container text-secondary"
        }`}
      >
        <Icon className="w-5 h-5" />
        {badge > 0 && (
          <span className="absolute -top-1 -right-1 min-w-4 h-4 bg-primary text-on-primary text-[9px] font-bold rounded-full flex items-center justify-center px-1">
            {badge}
          </span>
        )}
      </div>
      <div className="flex flex-col w-full">
        <div className="flex justify-between items-center w-full">
          <span className={`font-momentum text-sm font-bold ${isPrimary ? "text-on-primary-container" : "text-tertiary"}`}>
            {title}
          </span>
          <ChevronRight className={`w-4 h-4 ${isPrimary ? "text-primary" : "text-outline"}`} />
        </div>
        <span className={`text-[11px] mt-0.5 ${isPrimary ? "text-on-primary-container/80" : "text-on-surface-variant"}`}>
          {desc}
        </span>
      </div>
    </button>
  )
}

function BottomNav({ active, slug }: { active: "dashboard" | "agenda" | "venue" | "profile"; slug?: string }) {
  const router = useRouter()
  const base = slug ? `/conference/${slug}` : ""
  const items = [
    { key: "dashboard" as const, icon: LayoutDashboard, label: "Dashboard", href: "/dashboard" },
    { key: "agenda" as const, icon: CalendarDays, label: "Agenda", href: base ? `${base}/agenda` : "/dashboard" },
    { key: "venue" as const, icon: MapPin, label: "Venue", href: base ? `${base}/venue` : "/dashboard" },
    { key: "profile" as const, icon: User, label: "Profile", href: "/dashboard/profile" },
  ]
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 flex justify-around items-center bg-surface px-2 py-3 border-t border-outline-variant shadow-nav max-w-xl mx-auto">
      {items.map((item) => {
        const isActive = item.key === active
        return (
          <button
            key={item.key}
            onClick={() => router.push(item.href)}
            className={`flex flex-col items-center justify-center px-3 py-1 rounded-xl transition-all active:scale-90 ${
              isActive ? "text-primary bg-primary-container" : "text-on-surface-variant hover:text-primary"
            }`}
          >
            <item.icon className={`w-5 h-5 mb-0.5 ${isActive ? "fill-current" : ""}`} />
            <span className="font-momentum text-[10px] uppercase tracking-widest font-bold">{item.label}</span>
          </button>
        )
      })}
    </nav>
  )
}