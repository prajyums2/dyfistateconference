"use client"

import { useState, useEffect, useRef } from "react"
import Link from "next/link"
import { AlertCircle, ArrowRight, BadgeCheck, Loader2 } from "lucide-react"
import SearchableSelect from "@/components/searchable-select"

const STORAGE_KEY = "dyfi_registration_request"

interface Tracked {
  conferenceId: string
  id: string
  email: string
  status: "waiting" | "approved" | "rejected"
  delegateCode?: string
}

type TrackingState = "checking" | "tracking" | "none"

export default function RegisterForm({
  conferenceId,
  committees,
}: {
  conferenceId: string
  committees: { _id: string; name: string }[]
}) {
  const [committeeId, setCommitteeId] = useState("")
  const [committeeName, setCommitteeName] = useState("")
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [phone, setPhone] = useState("")
  const [organization, setOrganization] = useState("")
  const [designation, setDesignation] = useState("")
  const [website, setWebsite] = useState("")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const [done, setDone] = useState(false)

  const [tracking, setTracking] = useState<TrackingState>("checking")
  const [tracked, setTracked] = useState<Tracked | null>(null)
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // Restore a previously submitted application so a refresh never drops it.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) { setTracking("none"); return }
      const t = JSON.parse(raw) as Tracked
      if (t.conferenceId !== conferenceId || !t.id || !t.email) {
        localStorage.removeItem(STORAGE_KEY)
        setTracking("none")
        return
      }
      setTracked(t)
      setTracking("tracking")
    } catch {
      setTracking("none")
    }
  }, [conferenceId])

  // Live poll while an application is waiting — the committee's decision shows
  // up automatically without the delegate having to refresh or resubmit.
  useEffect(() => {
    if (!tracked || tracked.status === "approved" || tracked.status === "rejected") return
    if (pollRef.current) clearInterval(pollRef.current)
    const current = tracked
    async function check() {
      const res = await fetch(
        `/api/registration-requests/status?conferenceId=${current.conferenceId}&email=${encodeURIComponent(current.email)}&id=${current.id}`
      ).catch(() => null)
      if (!res) return
      const d = await res.json().catch(() => null)
      if (d?.found && d.status !== current.status) {
        setTracked((prev) => (prev && (d.status === "approved" || d.status === "rejected")
          ? { ...prev, status: d.status, delegateCode: d.delegateCode || prev.delegateCode }
          : prev))
        if (d.status === "approved" || d.status === "rejected") {
          if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null }
        }
      }
    }
    check()
    pollRef.current = setInterval(check, 5000)
    return () => {
      if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null }
    }
  }, [tracked])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError("")
    if (!committeeId) {
      setError("Please choose your district committee")
      return
    }
    if (!name.trim() || !email.trim() || !phone.trim()) {
      setError("Name, email and phone are required")
      return
    }
    setSaving(true)
    const res = await fetch("/api/registration-requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        conferenceId,
        committeeId,
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        organization: organization.trim() || undefined,
        designation: designation.trim() || undefined,
        website,
      }),
    })
    setSaving(false)

    if (!res.ok) {
      const data = await res.json().catch(() => ({}))
      setError(data.error || "Something went wrong. Please try again.")
      return
    }
    const data = await res.json().catch(() => ({}))
    const entry: Tracked = {
      conferenceId,
      id: data.id,
      email: email.trim().toLowerCase(),
      status: "waiting",
    }
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(entry)) } catch {}
    setTracked(entry)
    setDone(true)
  }

  function startOver() {
    try { localStorage.removeItem(STORAGE_KEY) } catch {}
    setTracked(null)
    setTracking("none")
    setDone(false)
  }

  // Delegate previously submitted → show live status screen instead of the form.
  if (tracking === "checking") {
    return (
      <div className="rounded-2xl border border-outline-variant bg-surface p-8 flex flex-col items-center gap-3 text-sm text-on-surface-variant">
        <Loader2 className="w-5 h-5 animate-spin text-primary" />
        Checking your application...
      </div>
    )
  }

  if (tracking === "tracking" && tracked) {
    return <TrackingCard tracked={tracked} onStartOver={startOver} />
  }

  if (done) {
    return <TrackingCard tracked={tracked!} onStartOver={startOver} showSubmitted />
  }

  const inputCls =
    "w-full rounded-xl border border-outline-variant bg-surface-container-low px-4 py-3 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none transition-shadow"

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="flex items-start gap-3 rounded-lg border border-error-container bg-error-container/50 p-3">
          <AlertCircle className="w-5 h-5 text-error shrink-0 mt-0.5" />
          <p className="text-sm text-on-error-container font-medium">{error}</p>
        </div>
      )}

      <div className="rounded-2xl border border-outline-variant bg-surface p-5 shadow-soft space-y-5">
        <div className="space-y-1.5">
          <label className="block pl-1 font-momentum text-xs font-extrabold uppercase tracking-wider text-on-surface-variant">
            District Committee <span className="text-error">*</span>
          </label>
          <SearchableSelect
            value={committeeName}
            onSelect={(v) => {
              const c = committees.find((item) => item.name === v)
              setCommitteeName(v)
              setCommitteeId(c?._id || "")
            }}
            placeholder="Select your district committee"
            invalid={!!error && !committeeId}
            options={committees.map((c) => ({ value: c.name, label: c.name }))}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="space-y-1.5">
            <label className="block pl-1 font-momentum text-xs font-extrabold uppercase tracking-wider text-on-surface-variant">
              Full Name <span className="text-error">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your full name"
              className={inputCls}
            />
          </div>
          <div className="space-y-1.5">
            <label className="block pl-1 font-momentum text-xs font-extrabold uppercase tracking-wider text-on-surface-variant">
              Email Address <span className="text-error">*</span>
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className={inputCls}
            />
          </div>
          <div className="space-y-1.5">
            <label className="block pl-1 font-momentum text-xs font-extrabold uppercase tracking-wider text-on-surface-variant">
              Mobile Number <span className="text-error">*</span>
            </label>
            <div className="flex">
              <span className="inline-flex items-center px-4 rounded-l-xl border border-r-0 border-outline-variant bg-surface-container-high text-on-surface-variant text-sm font-medium">
                +91
              </span>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="98765 43210"
                className="rounded-l-none rounded-r-xl border border-outline-variant bg-surface-container-low px-4 py-3 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none transition-shadow w-full"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="block pl-1 font-momentum text-xs font-extrabold uppercase tracking-wider text-on-surface-variant">
              Organization
            </label>
            <input
              type="text"
              value={organization}
              onChange={(e) => setOrganization(e.target.value)}
              placeholder="e.g. College / Unit (optional)"
              className={inputCls}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block pl-1 font-momentum text-xs font-extrabold uppercase tracking-wider text-on-surface-variant">
            Designation
          </label>
          <input
            type="text"
            value={designation}
            onChange={(e) => setDesignation(e.target.value)}
            placeholder="e.g. District Secretary (optional)"
            className={inputCls}
          />
        </div>

        {/* Honeypot — hidden from humans */}
        <div className="hidden" aria-hidden="true">
          <label htmlFor="website">Website</label>
          <input
            id="website"
            type="text"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
            tabIndex={-1}
            autoComplete="off"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="w-full rounded-xl bg-primary hover:bg-primary-dark text-on-primary py-4 px-6 flex items-center justify-center gap-2 transition-all duration-200 active:scale-[0.98] shadow-md disabled:opacity-60"
      >
        <span className="font-bold text-sm tracking-widest uppercase">
          {saving ? "Submitting..." : "Submit Registration Request"}
        </span>
        {!saving && <ArrowRight className="w-4 h-4" />}
      </button>

      <p className="text-[11px] text-on-surface-variant/80 text-center">
        Submitting a request does not create an account. You&apos;ll receive login credentials only after your district
        committee approves your registration.
      </p>
    </form>
  )
}

function TrackingCard({
  tracked,
  onStartOver,
  showSubmitted,
}: {
  tracked: Tracked
  onStartOver: () => void
  showSubmitted?: boolean
}) {
  const statusMeta: Record<Tracked["status"], { label: string; cls: string; pulse?: boolean }> = {
    waiting: { label: "Pending approval", cls: "bg-amber-100 text-amber-800 border-amber-200", pulse: true },
    approved: { label: "Approved — account created", cls: "bg-green-100 text-green-800 border-green-200" },
    rejected: { label: "Rejected", cls: "bg-red-100 text-red-800 border-red-200" },
  }
  const meta = statusMeta[tracked.status]

  return (
    <div className="rounded-2xl border border-outline-variant bg-surface p-8 text-center shadow-soft">
      <div
        className={`mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full ${
          tracked.status === "approved"
            ? "bg-green-100 text-green-700"
            : tracked.status === "rejected"
              ? "bg-red-100 text-red-600"
              : "bg-surface-container text-on-surface-variant"
        }`}
      >
        {tracked.status === "approved" ? (
          <BadgeCheck className="h-6 w-6" />
        ) : tracked.status === "rejected" ? (
          <AlertCircle className="h-6 w-6" />
        ) : (
          <span className={`h-5 w-5 rounded-full bg-amber-400 ${meta.pulse ? "animate-pulse" : ""}`} />
        )}
      </div>

      <h2 className="font-momentum text-lg font-extrabold text-tertiary">
        {showSubmitted ? "Request submitted" : "Application tracker"}
      </h2>

      <p className="mt-1 text-sm text-on-surface-variant break-all">for {tracked.email}</p>

      <div className={`mt-4 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium ${meta.cls}`}>
        {meta.pulse && <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />}
        {meta.label}
      </div>

      <div className="mt-6 space-y-3">
        {tracked.status === "waiting" && (
          <p className="text-sm text-on-surface-variant">
            Your application is queued with your district&apos;s registration committee. This page updates automatically
            the moment they approve you — you don&apos;t need to resubmit.
          </p>
        )}

        {tracked.status === "approved" && (
          <div className="rounded-xl border border-green-200 bg-green-50 p-4">
            <p className="text-sm text-green-800">
              Your delegate account has been created. Your credentials were sent via email to you. Sign in with your
              email and password to access the conference dashboard.
            </p>
            {tracked.delegateCode && (
              <p className="mt-2 text-xs text-green-700">
                Delegate code: <code className="font-mono font-semibold">{tracked.delegateCode}</code>
              </p>
            )}
          </div>
        )}

        {tracked.status === "rejected" && (
          <p className="text-sm text-on-surface-variant">
            Your application was not approved by the district committee. If you believe this is a mistake, contact your
            district committee directly.
          </p>
        )}
      </div>

      <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
        {tracked.status === "approved" && (
          <Link
            href="/login"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary hover:bg-primary-dark text-on-primary px-6 py-3 text-sm font-bold uppercase tracking-wider transition-colors w-full sm:w-auto"
          >
            Sign in to your dashboard
          </Link>
        )}
        {tracked.status !== "approved" && (
          <button
            type="button"
            onClick={onStartOver}
            className="w-full sm:w-auto rounded-xl border border-outline-variant text-on-surface-variant px-6 py-3 text-sm font-semibold hover:bg-surface-container transition-colors"
          >
            Use a different email
          </button>
        )}
      </div>
    </div>
  )
}