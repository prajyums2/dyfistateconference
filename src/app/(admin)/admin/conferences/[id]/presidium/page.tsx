"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { useSSE } from "@/lib/use-sse"

export default function PresidiumPage({ params }: { params: Promise<{ id: string }> }) {
  const [id, setId] = useState("")
  const [conference, setConference] = useState<any>(null)
  const [floorRequests, setFloorRequests] = useState<any[]>([])
  const [amendments, setAmendments] = useState<any>({ amendments: [], grouped: {} })
  const [speakingId, setSpeakingId] = useState<string | null>(null)
  const [timer, setTimer] = useState(0)
  const [maxTime, setMaxTime] = useState(180)

  useSSE(id, { floor_request_update: () => load() })

  useEffect(() => { params.then((p) => setId(p.id)) }, [params])

  function load() {
    if (!id) return
    fetch(`/api/conferences/${id}`).then((r) => r.json()).then(setConference)
    fetch(`/api/conferences/${id}/floor-requests`).then((r) => r.json()).then(setFloorRequests)
    fetch(`/api/conferences/${id}/amendments`).then((r) => r.json()).then(setAmendments)
  }
  useEffect(() => { load() }, [id])

  useEffect(() => {
    if (!speakingId) return
    const interval = setInterval(() => {
      setTimer((t) => {
        if (t <= 0) { clearInterval(interval); return 0 }
        return t - 1
      })
    }, 1000)
    return () => clearInterval(interval)
  }, [speakingId])

  async function floorAction(requestId: string, action: string) {
    await fetch(`/api/conferences/${id}/floor-requests`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ requestId, action }),
    })
    if (action === "approve") {
      setSpeakingId(requestId)
      setTimer(180)
    }
    if (action === "done") setSpeakingId(null)
    load()
  }

  async function resolveAmendment(amendmentId: string, status: string) {
    await fetch(`/api/conferences/${id}/amendments`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amendmentId, status }),
    })
    load()
  }

  const waiting = floorRequests.filter((r) => r.status === "waiting")
  const speaking = floorRequests.find((r) => r.status === "speaking")
  const done = floorRequests.filter((r) => r.status === "done")

  const amendmentList = Array.isArray(amendments) ? amendments : amendments.amendments || []
  const pendingAmendments = amendmentList.filter((a: any) => a.status === "pending")

  const mins = Math.floor(timer / 60)
  const secs = timer % 60

  return (
    <div className="flex-1 flex flex-col">
      <header className="border-b bg-white dark:bg-neutral-950">
        <div className="flex h-14 items-center gap-3 px-6">
          <Link href="/admin" className="text-sm text-neutral-500">Conferences</Link>
          <span className="text-neutral-300">/</span>
          <Link href={`/admin/conferences/${id}`} className="text-sm text-neutral-500">{conference?.title || "..."}</Link>
          <span className="text-neutral-300">/</span>
          <span className="text-sm font-medium text-neutral-900 dark:text-white">Presidium</span>
        </div>
      </header>

      <main className="flex-1 p-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Floor queue */}
        <div className="rounded-xl border bg-white dark:bg-neutral-900 dark:border-neutral-700 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-neutral-900 dark:text-white">Floor Queue</h2>
            <span className="text-xs text-neutral-400">{waiting.length} waiting · {done.length} done</span>
          </div>

          {speaking && (
            <div className="rounded-lg bg-red-50 border border-red-200 dark:bg-red-900/20 dark:border-red-800 p-4 mb-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] uppercase tracking-widest text-red-600 font-semibold">Speaking Now</p>
                  <p className="text-sm font-medium text-neutral-900 dark:text-white mt-1">{speaking.delegateName}</p>
                  <p className="text-xs text-neutral-500">{speaking.delegationName} · {speaking.topic}</p>
                </div>
                <div className="text-right">
                  <div className="font-mono text-2xl font-bold text-red-600">{mins}:{String(secs).padStart(2, "0")}</div>
                  <p className="text-[10px] text-neutral-400">/ {maxTime}s limit</p>
                </div>
              </div>
              <div className="mt-3 flex gap-2">
                <Button size="sm" variant="outline" onClick={() => setTimer(maxTime)}>Reset</Button>
                <Button size="sm" onClick={() => floorAction(speaking._id, "done")}>Mark Done</Button>
              </div>
            </div>
          )}

          {waiting.length === 0 && !speaking ? (
            <p className="text-sm text-neutral-400 text-center py-8">No delegates waiting for the floor.</p>
          ) : (
            <div className="space-y-2">
              {waiting.map((r) => (
                <div key={r._id} className="flex items-center justify-between rounded-lg border p-3 dark:border-neutral-700">
                  <div>
                    <p className="text-sm font-medium text-neutral-900 dark:text-white">{r.delegateName}</p>
                    <p className="text-xs text-neutral-500">{r.delegationName} · {r.topic}</p>
                  </div>
                  <Button size="sm" onClick={() => floorAction(r._id, "approve")}>Approve</Button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Amendments triage */}
        <div className="rounded-xl border bg-white dark:bg-neutral-900 dark:border-neutral-700 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-neutral-900 dark:text-white">Amendment Triage</h2>
            <span className="text-xs text-neutral-400">{pendingAmendments.length} pending</span>
          </div>

          {amendmentList.length === 0 ? (
            <p className="text-sm text-neutral-400 text-center py-8">No amendments yet.</p>
          ) : (
            <div className="space-y-2">
              {amendmentList.map((a: any) => (
                <div key={a._id} className="rounded-lg border p-3 dark:border-neutral-700">
                  <p className="text-sm text-neutral-900 dark:text-white">{a.text}</p>
                  <p className="text-xs text-neutral-500 mt-1">Proposed by {a.proposedByName || "—"}</p>
                  <div className="flex items-center gap-2 mt-2">
                    <span className={`text-[10px] rounded-full px-2 py-0.5 ${
                      a.status === "accepted" ? "bg-green-100 text-green-700" :
                      a.status === "rejected" ? "bg-red-100 text-red-700" :
                      "bg-amber-100 text-amber-700"
                    }`}>{a.status}</span>
                    {a.status === "pending" && (
                      <div className="flex gap-1.5">
                        <button onClick={() => resolveAmendment(a._id, "accepted")} className="text-[11px] text-green-600 underline">Accept</button>
                        <button onClick={() => resolveAmendment(a._id, "rejected")} className="text-[11px] text-red-600 underline">Reject</button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
