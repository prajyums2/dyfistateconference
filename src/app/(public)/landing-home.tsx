"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { CalendarRange, Loader2, LogIn, MapPin, UserPlus } from "lucide-react"
import { splitTitle } from "@/lib/title-utils"
import PWAInstall from "@/components/pwa-install"

export default function LandingHome() {
  const router = useRouter()
  const [conference, setConference] = useState<any>(null)
  const [checking, setChecking] = useState(true)

  useEffect(() => {
    fetch("/api/auth/session")
      .then((r) => r.json())
      .then((s) => {
        if (s?.user) {
          router.replace(s.user.role === "admin" || s.user.role === "super_admin" ? "/admin" : "/dashboard")
        }
      })
      .catch(() => {})
      .finally(() => setChecking(false))
  }, [router])

  useEffect(() => {
    fetch("/api/public-conference")
      .then((r) => r.json())
      .then((d) => {
        if (d?.conference) setConference(d.conference)
      })
      .catch(() => {})
  }, [])

  if (checking) {
    return (
      <div className="min-h-screen bg-surface-dim flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    )
  }

  const venue = conference?.venue || "Venue to be announced"
  const startLabel = conference?.startDate
    ? new Date(conference.startDate).toLocaleDateString("en-IN", { day: "numeric", month: "short" })
    : "Dates to be announced"
  const endLabel = conference?.endDate
    ? new Date(conference.endDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
    : ""
  const title = conference?.title || "DYFI Conference"
  const [heroFirst, heroRest] = splitTitle(title)

  return (
    <div className="min-h-screen bg-surface-dim text-on-surface flex flex-col relative">
      {/* Subtle black & white background — cinematic conference hall */}
      <div className="fixed inset-0 z-0 pointer-events-none" aria-hidden="true">
        <img
          src="/images/conference-hall.png"
          alt=""
          className="w-full h-full object-cover grayscale opacity-[0.06]"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-surface-dim/60 via-surface-dim/70 to-surface-dim" />
      </div>
      <div className="relative z-10 flex flex-col flex-1">
        {/* Header */}
        <header className="bg-surface border-b border-outline-variant sticky top-0 z-40">
          <div className="mx-auto max-w-3xl px-4 h-16 flex items-center justify-between">
            <Link href="/" className="flex items-center gap-3">
              <img
                src="/739855454_1494762846024297_5690446040291900008_n.jpeg"
                alt="DYFI"
                className="h-11 w-auto object-contain"
              />
              <div className="hidden sm:block">
                <p className="font-momentum text-sm font-extrabold text-tertiary leading-tight tracking-wide">
                  DYFI <span className="text-primary">Conference</span>
                </p>
                <p className="text-[10px] uppercase tracking-widest text-on-surface-variant">{title}</p>
              </div>
            </Link>
          </div>
        </header>

        {/* Hero — logo, black & white imaging */}
        <main className="mx-auto w-full max-w-3xl px-4 pt-6 pb-10">
          <section className="relative overflow-hidden rounded-2xl border border-outline-variant bg-surface-container-low flex items-center justify-center shadow-soft">
            <div className="absolute inset-0 flex items-center justify-center">
              <img
                src="/images/conference-logo.png"
                alt=""
                className="w-full h-full object-cover opacity-20 grayscale contrast-125"
              />
            </div>
            <div className="absolute inset-0 bg-gradient-to-b from-surface-container-low via-surface-container-low/70 to-surface-container-low" />
            <div className="relative z-10 w-full flex flex-col items-center justify-center py-14 px-6 text-center">
              <img
                src="/images/conference-logo.png"
                alt={`${title} logo`}
                className="w-40 sm:w-52 object-contain rounded-xl mb-5 shadow-[0_8px_24px_rgba(0,0,0,0.08)] ring-1 ring-white/40"
              />
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-primary mb-2">
                {conference?.level ? `${conference.level} Conference` : "State Conference"}
              </p>
              <h1 className="font-momentum text-3xl sm:text-4xl font-black leading-[1.05] tracking-tight">
                <span className="text-primary">{heroFirst.toUpperCase()}</span>{" "}
                <span className="text-tertiary">{heroRest?.toUpperCase() || "CONFERENCE"}</span>
              </h1>
              <div className="flex flex-wrap gap-x-4 gap-y-1 mt-4 text-[13px] font-medium text-on-surface-variant justify-center">
                <span className="inline-flex items-center gap-1.5">
                  <CalendarRange className="w-3.5 h-3.5 text-primary" />
                  {startLabel}
                  {endLabel ? ` – ${endLabel}` : ""}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-primary" />
                  {venue}
                </span>
              </div>
            </div>
          </section>

          {/* Two CTAs only */}
          <section className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Link
            href="/register"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary text-on-primary px-6 py-4 text-sm font-bold uppercase tracking-wider hover:bg-primary-dark transition-colors active:scale-[0.98]"
          >
            <UserPlus className="w-4 h-4" />
            Register
          </Link>
          <Link
            href="/login"
            className="inline-flex items-center justify-center gap-2 rounded-xl border-2 border-primary bg-surface text-primary px-6 py-4 text-sm font-bold uppercase tracking-wider hover:bg-primary-container transition-colors active:scale-[0.98]"
          >
            <LogIn className="w-4 h-4" />
            Sign In
          </Link>
        </section>
      </main>
      </div>

      {/* Footer */}
      <footer className="border-t border-outline-variant bg-surface mt-auto">
        <div className="mx-auto max-w-3xl px-4 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
          <p className="text-xs uppercase tracking-widest text-on-surface-variant">
            {title} · {venue}
          </p>
          <Link href="/login" className="text-xs font-bold text-primary hover:text-primary-dark">
            Already registered? Sign in
          </Link>
        </div>
      </footer>

      <PWAInstall />
    </div>
  )
}