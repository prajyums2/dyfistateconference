"use client"

import { useEffect, useState, useMemo, useRef } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { signOut } from "next-auth/react"
import {
  LayoutDashboard,
  Building2,
  GitBranch,
  Settings,
  ScrollText,
  PanelLeftClose,
  PanelLeftOpen,
  LogOut,
  ChevronRight,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import { conferenceSections, SECTION_TO_COMMITTEE, type ConferenceSection } from "@/lib/conference-sections"
import type { CommitteeType } from "@/lib/api-helpers"

const LOGO = "/739855454_1494762846024297_5690446040291900008_n.jpeg"

type SectionLink = { href: string; label: string; icon: React.ElementType }

interface Props {
  sessionUser: { name: string; email: string; role: string }
  isSuperAdmin: boolean
}

const GLOBAL_LINKS: SectionLink[] = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/committees", label: "Committees", icon: GitBranch },
  { href: "/admin/conferences/new", label: "New Conference", icon: Building2 },
  { href: "/admin/audit-logs", label: "Audit Log", icon: ScrollText },
]

export default function AdminSidebar({ sessionUser, isSuperAdmin }: Props) {
  const pathname = usePathname()
  const [collapsed, setCollapsed] = useState(false)
  const [openTypes, setOpenTypes] = useState<Record<string, boolean>>({})

  // Detect "inside a conference" from the URL itself so this single sidebar
  // works for both the global /admin area and conference sub-areas.
  const match = pathname.match(/^\/admin\/conferences\/([^/]+)(?:\/|$)/)
  const conferenceId = match ? match[1] : null
  const [title, setTitle] = useState<string | null>(null)
  const [allowedTypes, setAllowedTypes] = useState<CommitteeType[] | null>(null)
  const [isAdminView, setIsAdminView] = useState(false)
  const [loaded, setLoaded] = useState(!conferenceId)

  useEffect(() => {
    if (!conferenceId) {
      setTitle(null)
      setAllowedTypes(null)
      setLoaded(true)
      return
    }
    let cancelled = false
    setTitle(null)
    setLoaded(false)
    fetch(`/api/conferences/${conferenceId}/my-committees`)
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) return
        setTitle(data?.conferenceTitle ?? conferenceId)
        const admin = Boolean(isSuperAdmin || data?.isConferenceAdmin)
        setIsAdminView(admin)
        if (admin) {
          setAllowedTypes(["presidium", "registration", "upper", "credential", "prameyam", "minutes"])
        } else {
          setAllowedTypes(data?.committeeTypes ?? [])
        }
        setLoaded(true)
      })
      .catch(() => {
        if (cancelled) return
        setTitle(null)
        setAllowedTypes(null)
        setLoaded(true)
      })
    return () => {
      cancelled = true
    }
  }, [conferenceId, isSuperAdmin])

  // Which sections to render.
  const sections = useMemo(() => {
    if (!conferenceId || !loaded) return []
    const all = conferenceSections(conferenceId)
    if (isAdminView) return all
    if (allowedTypes && allowedTypes.length > 0) {
      return all.filter((s) => {
        const committeeType = SECTION_TO_COMMITTEE[s.type]
        return committeeType ? allowedTypes.includes(committeeType as CommitteeType) : false
      })
    }
    return []
  }, [conferenceId, loaded, isAdminView, allowedTypes])

  // Auto-expand the section matching the current page.
  useEffect(() => {
    if (!conferenceId) return
    for (const s of sections) {
      const inside = s.links.some((l) => pathname === l.h || pathname.startsWith(l.h + "/"))
      if (inside || pathname.includes(`/committee/${s.type}`)) {
        setOpenTypes((prev) => (prev[s.type] ? prev : { ...prev, [s.type]: true }))
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, sections])

  if (collapsed) {
    return (
      <aside className="hidden lg:flex lg:flex-col w-12 flex-shrink-0 border-r bg-white dark:bg-neutral-950">
        <div className="flex h-14 items-center justify-center border-b">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setCollapsed(false)}
            aria-label="Expand sidebar"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </Button>
        </div>
        <nav className="flex-1 pt-2 space-y-2 px-2">
          {GLOBAL_LINKS.filter((l) => l.href !== "/admin/committees" || isSuperAdmin).map((l) => {
            const active = pathname === l.href
            return (
              <Link
                key={l.href}
                href={l.href}
                title={l.label}
                className={cn(
                  "flex items-center justify-center rounded-lg py-2",
                  active
                    ? "bg-neutral-100 text-neutral-900 dark:bg-neutral-800 dark:text-white"
                    : "text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                )}
              >
                <l.icon className="h-4 w-4" />
              </Link>
            )
          })}
          {conferenceId &&
            sections.map((s) => (
              <Link
                key={s.type}
                href={`/admin/conferences/${conferenceId}/committee/${s.type}`}
                title={s.title}
                className={cn(
                  "flex items-center justify-center rounded-lg py-2",
                  pathname.includes(`/committee/${s.type}`)
                    ? "bg-neutral-100 dark:bg-neutral-800"
                    : "text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                )}
              >
                <span className={cn("h-2 w-2 rounded-full", s.accent.split(" ")[0].replace("border-", "bg-"))} />
              </Link>
            ))}
        </nav>
        <div className="p-2 border-t">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => signOut({ callbackUrl: "/" })}
            aria-label="Log out"
            title="Log out"
            className="w-full"
          >
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </aside>
    )
  }

  return (
    <aside className="hidden lg:flex lg:flex-col w-56 flex-shrink-0 border-r bg-white dark:bg-neutral-950 overflow-y-auto">
      <div
        className={cn(
          "flex h-14 items-center justify-between gap-2 px-4 border-b",
          conferenceId ? "px-4" : "px-4"
        )}
      >
        {conferenceId ? (
          <p className="text-xs font-medium text-neutral-400 truncate">{title ?? conferenceId}</p>
        ) : (
          <div className="flex items-center gap-2 min-w-0">
            <img src={LOGO} alt="DYFI" className="h-7 w-7 rounded-md object-cover" />
            <span className="font-semibold text-sm text-neutral-900 dark:text-white">DYFI Admin</span>
          </div>
        )}
        <Button variant="ghost" size="icon" onClick={() => setCollapsed(true)} aria-label="Collapse sidebar">
          <PanelLeftClose className="h-4 w-4" />
        </Button>
      </div>

      <nav className="flex-1 p-2 space-y-1">
        {!conferenceId && (
          <>
            <div className="pt-1 pb-1 px-3">
              <p className="text-xs font-medium text-neutral-400 uppercase tracking-wider">Main</p>
            </div>
            {GLOBAL_LINKS.filter((l) => l.href !== "/admin/committees" || isSuperAdmin).map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  pathname === l.href
                    ? "bg-neutral-100 text-neutral-900 dark:bg-neutral-800 dark:text-white"
                    : "text-neutral-700 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-neutral-800"
                )}
              >
                <l.icon className="h-4 w-4" />
                {l.label}
              </Link>
            ))}
          </>
        )}

        {conferenceId && (
          <>
            <Link
              href={`/admin/conferences/${conferenceId}`}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                pathname === `/admin/conferences/${conferenceId}`
                  ? "bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400"
                  : "text-neutral-700 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800"
              )}
            >
              <LayoutDashboard className="h-4 w-4" />
              Overview
            </Link>
            <div className="pt-3 pb-1 px-3">
              <p className="text-xs font-medium text-neutral-400 uppercase tracking-wider">Committees</p>
            </div>
            {sections.map((s) => {
              const t = s.accent.split(" ")[0].replace("border-", "bg-")
              const active = s.links.some((l) => pathname === l.h || pathname.startsWith(l.h + "/"))
              const open = openTypes[s.type] ?? false
              // Logistics & Setup always visible to admins only (handled by allowedTypes filter).
              return (
                <Collapsible key={s.type} open={open} onOpenChange={(v) => setOpenTypes((p) => ({ ...p, [s.type]: v }))}>
                  <CollapsibleTrigger asChild>
                    <button
                      className={cn(
                        "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                        active
                          ? "bg-neutral-100 text-neutral-900 dark:bg-neutral-800 dark:text-white"
                          : "text-neutral-700 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800"
                      )}
                    >
                      <span className={cn("h-2 w-2 flex-shrink-0 rounded-full", t)} />
                      <span className="flex-1 text-left truncate">{s.title}</span>
                      <ChevronRight className={cn("h-3.5 w-3.5 text-neutral-400 transition-transform", open && "rotate-90")} />
                    </button>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <div className="ml-6 mt-1 space-y-0.5 border-l pl-3">
                      <Link
                        href={`/admin/conferences/${conferenceId}/committee/${s.type}`}
                        className={cn(
                          "block rounded-md px-2 py-1.5 text-xs font-medium transition-colors",
                          pathname.includes(`/committee/${s.type}`)
                            ? "text-red-600 dark:text-red-400"
                            : "text-neutral-500 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-neutral-800"
                        )}
                      >
                        {s.title} Dashboard
                      </Link>
                      {s.links.map((l) => {
                        const linkActive = pathname === l.h || pathname.startsWith(l.h + "/")
                        return (
                          <Link
                            key={l.h}
                            href={l.h}
                            className={cn(
                              "block rounded-md px-2 py-1.5 text-xs font-medium transition-colors",
                              linkActive
                                ? "bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400"
                                : "text-neutral-500 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-neutral-800"
                            )}
                          >
                            {l.l}
                          </Link>
                        )
                      })}
                    </div>
                  </CollapsibleContent>
                </Collapsible>
              )
            })}
          </>
        )}
      </nav>

      <div className="p-3 border-t">
        <div className="flex items-center justify-between gap-3 rounded-lg px-3 py-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-7 w-7 rounded-full bg-neutral-100 flex items-center justify-center text-xs font-medium text-neutral-600 flex-shrink-0 dark:bg-neutral-800 dark:text-neutral-400">
              {(sessionUser.name || "U").charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-neutral-900 truncate dark:text-white">{sessionUser.name}</p>
              <p className="text-xs text-neutral-400 truncate">{sessionUser.email}</p>
            </div>
          </div>
          <Button variant="ghost" size="icon" onClick={() => signOut({ callbackUrl: "/" })} aria-label="Log out" title="Log out">
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </aside>
  )
}
