"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"

interface RequestItem {
  _id: string
  name: string
  email: string
  phone: string
  designation?: string
  status: "waiting" | "approved" | "rejected"
  delegateCode?: string
  generatedPassword?: string
  delegate?: { _id: string; name: string; email: string; delegateCode?: string } | null
  committee?: { _id: string; name: string } | null
  createdAt: string
  approvedAt?: string
}

export default function RegistrationCommitteePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const [id, setId] = useState("")
  const [conference, setConference] = useState<any>(null)
  const [requests, setRequests] = useState<RequestItem[]>([])
  const [maxDelegates, setMaxDelegates] = useState(25)
  const [registeredCounts, setRegisteredCounts] = useState<Record<string, number>>({})
  const [busy, setBusy] = useState<string | null>(null)
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const [lastCreds, setLastCreds] = useState<{ email: string; password: string; delegateCode: string; emailStatus?: string } | null>(null)

  useEffect(() => { params.then((p) => setId(p.id)) }, [params])

  function loadData() {
    if (!id) return
    fetch(`/api/conferences/${id}`).then((r) => r.json()).then((c) => {
      setConference(c)
      const config = (c.committeeConfigs || []).find((x: any) => x.level === "district")
      setMaxDelegates(config?.maxDelegates ?? 25)
    })
    fetch(`/api/registration-requests?conferenceId=${id}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.error) { setError(d.error); return }
        setRequests(d.requests || [])
        const counts: Record<string, number> = {}
        for (const reg of d.registrations || []) {
          const key = String(reg.committee)
          counts[key] = (counts[key] || 0) + 1
        }
        setRegisteredCounts(counts)
      })
  }

  useEffect(() => { loadData() }, [id])

  // Live updates: new requests / approvals arrive via SSE and the dashboard
  // refreshes automatically — no manual reload needed.
  useEffect(() => {
    if (!id) return
    let active = true
    const es = new EventSource(`/api/sse?conferenceId=${id}`)
    es.addEventListener("registration_requests", () => {
      if (active) loadData()
    })
    return () => {
      active = false
      es.close()
    }
  }, [id])

  async function decide(reqId: string, action: "approve" | "reject") {
    setBusy(reqId)
    setError("")
    setMessage("")
    setLastCreds(null)
    const res = await fetch(`/api/registration-requests/${reqId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    })
    setBusy(null)
    if (!res.ok) {
      const d = await res.json()
      setError(d.error || "Failed to update")
      loadData()
      return
    }
    const d = await res.json()
    if (action === "approve" && d.credentials) {
      setLastCreds({ ...d.credentials, emailStatus: d.emailStatus })
    } else {
      setMessage(action === "approve" ? "Request approved." : "Request rejected.")
    }
    loadData()
  }

  const waiting = requests.filter((r) => r.status === "waiting")
  const buckets = new Map<string, RequestItem[]>()
  for (const r of requests) {
    const key = r.committee?._id || "unknown"
    const arr = buckets.get(key) || []
    arr.push(r)
    buckets.set(key, arr)
  }

  const bucketSummaries = Array.from(buckets.entries()).map(([committeeId, items]) => {
    const committee = items[0]?.committee
    const used = (registeredCounts[committeeId] || 0) + items.filter((i) => i.status !== "rejected").length
    const full = used >= maxDelegates
    return { committeeId, committeeName: committee?.name || "Unknown", used, full, items }
  })

  return (
    <div className="flex-1 flex flex-col">
      <header className="border-b bg-white dark:bg-neutral-950">
        <div className="flex h-14 items-center gap-3 px-6">
          <Link href="/admin" className="text-sm text-neutral-500">Conferences</Link>
          <span className="text-neutral-300 dark:text-neutral-600">/</span>
          <Link href={`/admin/conferences/${id}`} className="text-sm text-neutral-500">{conference?.title || "..."}</Link>
          <span className="text-neutral-300 dark:text-neutral-600">/</span>
          <span className="text-sm font-medium text-neutral-900 dark:text-white">Registration Committee</span>
        </div>
      </header>

      <main className="flex-1 p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-lg font-semibold text-neutral-900 dark:text-white">Registration Committee</h1>
            <p className="text-sm text-neutral-500">
              {waiting.length} waiting &middot; district-wise queues, quota {maxDelegates} per district
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-green-50 border border-green-200 px-2.5 py-1 text-[11px] font-medium text-green-700 dark:bg-green-900/20 dark:border-green-800 dark:text-green-400">
            <span className="h-1.5 w-1.5 rounded-full bg-green-500 animate-pulse" />
            Live updates
          </span>
        </div>

        {message && (
          <div className="rounded-lg bg-green-50 border border-green-200 p-3 text-sm text-green-700 mb-4 dark:bg-green-900/20 dark:border-green-800 dark:text-green-400">{message}</div>
        )}
        {error && (
          <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700 mb-4 dark:bg-red-900/20 dark:border-red-800 dark:text-red-400">{error}</div>
        )}

        {lastCreds && (
          <div className="rounded-xl border border-green-200 bg-green-50 p-4 mb-6 dark:bg-green-900/20 dark:border-green-800">
            <div className="flex items-center justify-between gap-3 mb-2 flex-wrap">
              <p className="text-sm font-semibold text-green-800 dark:text-green-300">Approved — credentials sent via email to the delegate</p>
              <div className="flex items-center gap-2">
                {lastCreds.emailStatus === "sent" && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-green-600 px-2.5 py-1 text-[11px] font-medium text-white">
                    Credentials emailed to delegate
                  </span>
                )}
                {lastCreds.emailStatus === "failed" && (
                  <span className="inline-flex items-center rounded-full bg-red-100 px-2.5 py-1 text-[11px] font-medium text-red-700 dark:bg-red-900/40 dark:text-red-300">
                    Email failed — share manually below
                  </span>
                )}
                {lastCreds.emailStatus === "not_configured" && (
                  <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-medium text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
                    Email not configured — share manually below
                  </span>
                )}
                <a
                  href="https://mail.google.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center rounded-lg bg-white border border-green-300 px-3 py-1.5 text-[11px] font-semibold text-green-700 hover:bg-green-100 dark:bg-neutral-900 dark:border-green-800 dark:text-green-300 dark:hover:bg-neutral-800"
                >
                  Open Gmail
                </a>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
              <div className="rounded-lg bg-white px-3 py-2 border dark:bg-neutral-900 dark:border-neutral-700">
                <p className="text-[11px] text-neutral-500">Email</p>
                <p className="font-mono text-xs text-neutral-900 dark:text-white">{lastCreds.email}</p>
              </div>
              <div className="rounded-lg bg-white px-3 py-2 border dark:bg-neutral-900 dark:border-neutral-700">
                <p className="text-[11px] text-neutral-500">Password</p>
                <p className="font-mono text-xs text-neutral-900 dark:text-white">{lastCreds.password}</p>
              </div>
              <div className="rounded-lg bg-white px-3 py-2 border dark:bg-neutral-900 dark:border-neutral-700">
                <p className="text-[11px] text-neutral-500">Delegate code</p>
                <p className="font-mono text-xs text-neutral-900 dark:text-white">{lastCreds.delegateCode}</p>
              </div>
            </div>
          </div>
        )}

        <div className="space-y-6">
          {bucketSummaries.length === 0 && (
            <div className="rounded-xl border border-dashed p-10 text-center text-sm text-neutral-500">
              No registration requests yet. Share the conference "Register" link with delegates.
            </div>
          )}

          {bucketSummaries
            .sort((a, b) => a.committeeName.localeCompare(b.committeeName))
            .map((bucket) => (
              <div key={bucket.committeeId} className="rounded-xl border bg-white dark:bg-neutral-900 dark:border-neutral-700 overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3 border-b dark:border-neutral-700">
                  <div>
                    <h2 className="text-sm font-semibold text-neutral-900 dark:text-white">{bucket.committeeName}</h2>
                    <p className="text-xs text-neutral-500">{bucket.items.length} requests</p>
                  </div>
                  <div className="text-right">
                    <div className={`text-sm font-mono font-semibold ${bucket.full ? "text-red-600" : "text-neutral-900 dark:text-white"}`}>
                      {Math.max(bucket.used, (registeredCounts[bucket.committeeId] || 0))} / {maxDelegates}
                    </div>
                    <p className="text-[11px] text-neutral-400">{bucket.full ? "Quota full" : "delegates"}</p>
                  </div>
                </div>

                <div className="divide-y dark:divide-neutral-700">
                  {bucket.items.map((r) => (
                    <div key={r._id} className="px-4 py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-medium text-neutral-900 dark:text-white">{r.name}</span>
                          {r.delegateCode && (
                            <code className="rounded bg-neutral-100 px-1.5 py-0.5 text-[11px] font-mono text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">{r.delegateCode}</code>
                          )}
                          <span className={`text-[11px] rounded-full px-2 py-0.5 ${
                            r.status === "waiting" ? "bg-amber-100 text-amber-700"
                            : r.status === "approved" ? "bg-green-100 text-green-700"
                            : "bg-neutral-100 text-neutral-500"
                          }`}>{r.status}</span>
                        </div>
                        <p className="text-xs text-neutral-500 mt-0.5 break-all">
                          {r.email} &middot; {r.phone}
                          {r.designation ? ` · ${r.designation}` : ""}
                        </p>
                        <p className="text-[11px] text-neutral-400">{new Date(r.createdAt).toLocaleString("en-IN")}</p>
                      </div>

                      <div className="flex items-center gap-2 flex-shrink-0">
                        {r.status === "waiting" && (
                          <>
                            <Button size="sm" variant="outline" onClick={() => decide(r._id, "reject")} disabled={busy === r._id}>
                              Reject
                            </Button>
                            <Button size="sm" onClick={() => decide(r._id, "approve")} disabled={busy === r._id}>
                              {busy === r._id ? "Working..." : "Approve"}
                            </Button>
                          </>
                        )}
                        {r.status === "approved" && r.generatedPassword && (
                          <code className="rounded bg-neutral-100 px-1.5 py-0.5 text-[11px] font-mono text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300" title={r.generatedPassword}>
                            {r.generatedPassword}
                          </code>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
        </div>
      </main>
    </div>
  )
}