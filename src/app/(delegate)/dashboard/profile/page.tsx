"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { signOut } from "next-auth/react"
import { User as UserIcon, Mail, Phone, Building2, Briefcase, ChevronLeft, LogOut } from "lucide-react"
import { LayoutDashboard, CalendarDays, MapPin, User } from "lucide-react"

export default function DelegateProfilePage() {
  const router = useRouter()
  const [user, setUser] = useState<{ name?: string; email?: string; phone?: string; organization?: string; designation?: string } | null>(null)

  useEffect(() => {
    fetch("/api/auth/session").then((r) => r.json()).then((s) => {
      if (!s?.user) { router.push("/login"); return }
      setUser(s.user)
    })
    fetch("/api/user/profile").then((r) => r.json()).then((d) => {
      if (!d.error) setUser(d)
    })
  }, [])

  if (!user) {
    return (
      <div className="min-h-screen bg-surface-dim flex items-center justify-center">
        <p className="text-sm text-on-surface-variant">Loading...</p>
      </div>
    )
  }

  const rows = [
    { icon: UserIcon, label: "Name", value: user.name },
    { icon: Mail, label: "Email", value: user.email },
    { icon: Phone, label: "Phone", value: user.phone || "—" },
    { icon: Building2, label: "Organization", value: user.organization || "—" },
    { icon: Briefcase, label: "Designation", value: user.designation || "—" },
  ]

  return (
    <div className="min-h-screen bg-surface-dim pb-28">
      <header className="bg-surface border-b border-outline-variant px-4 py-3 flex items-center gap-3">
        <Link href="/dashboard" className="text-sm text-on-surface-variant hover:text-primary flex items-center gap-1">
          <ChevronLeft className="w-4 h-4" /> Dashboard
        </Link>
        <span className="text-outline">/</span>
        <span className="font-momentum text-sm font-extrabold text-tertiary">Profile</span>
      </header>

      <main className="max-w-lg mx-auto p-4">
        <div className="rounded-2xl border border-outline-variant bg-surface p-6 shadow-soft">
          <p className="text-sm text-on-surface-variant mb-5">
            Your profile details are managed by the conference administration. Contact your district committee to update them.
          </p>
          <div className="divide-y divide-outline-variant">
            {rows.map((r) => (
              <div key={r.label} className="flex items-center gap-3 py-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-surface-container text-on-surface-variant flex-shrink-0">
                  <r.icon className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-wider text-on-surface-variant font-semibold">{r.label}</p>
                  <p className="text-sm font-medium text-tertiary truncate">{r.value}</p>
                </div>
              </div>
            ))}
          </div>
          <Link
            href="/dashboard"
            className="block w-full rounded-xl bg-primary text-on-primary py-3 text-sm font-bold text-center hover:bg-primary-dark transition-all uppercase tracking-wider"
          >
            Back to Dashboard
          </Link>
          <button
            onClick={() => signOut({ callbackUrl: "/" })}
            className="mt-3 w-full inline-flex items-center justify-center gap-2 rounded-xl border border-outline-variant text-on-surface-variant hover:bg-surface-container hover:text-primary transition-colors py-3 text-sm font-semibold uppercase tracking-wider"
          >
            <LogOut className="w-4 h-4" />
            Log Out
          </button>
        </div>
      </main>

      <BottomNav active="profile" />
    </div>
  )
}

function BottomNav({ active }: { active: "dashboard" | "agenda" | "venue" | "profile" }) {
  const router = useRouter()
  const items = [
    { key: "dashboard" as const, icon: LayoutDashboard, label: "Dashboard", href: "/dashboard" },
    { key: "agenda" as const, icon: CalendarDays, label: "Agenda", href: "/dashboard" },
    { key: "venue" as const, icon: MapPin, label: "Venue", href: "/dashboard" },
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