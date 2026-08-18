"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"

export default function MotionsPage({ params }: { params: Promise<{ id: string }> }) {
  const [id, setId] = useState("")
  const [conference, setConference] = useState<any>(null)
  const [motions, setMotions] = useState<any[]>([])
  const [suggestions, setSuggestions] = useState<any[]>([])
  const [selectedMotion, setSelectedMotion] = useState<string | null>(null)

  useEffect(() => { params.then((p) => setId(p.id)) }, [params])

  useEffect(() => {
    if (!id) return
    fetch(`/api/conferences/${id}`).then((r) => r.json()).then(setConference)
    loadMotions()
  }, [id])

  function loadMotions() {
    fetch(`/api/motions?conferenceId=${id}`).then((r) => r.json()).then(setMotions)
  }

  function loadSuggestions(motionId: string) {
    setSelectedMotion(motionId)
    fetch(`/api/suggestions?motionId=${motionId}`).then((r) => r.json()).then(setSuggestions)
  }

  async function handleAction(motionId: string, action: string, result?: string) {
    await fetch(`/api/motions/${motionId}/resolve`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, result }),
    })
    loadMotions()
  }

  async function approveSuggestion(suggestionId: string) {
    await fetch("/api/suggestions", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ suggestionId, status: "approved", publicContent: "Approved by presidium" }),
    })
    loadSuggestions(selectedMotion!)
  }

  const statusColors: Record<string, string> = {
    submitted: "bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300",
    discussing: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
    passed: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
    failed: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
    passed_with_amendments: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  }

  return (
    <div className="flex-1 flex flex-col">
      <header className="border-b bg-white dark:bg-neutral-950">
        <div className="flex h-14 items-center gap-3 px-6">
          <Link href="/admin" className="text-sm text-neutral-500">Conferences</Link>
          <span className="text-neutral-300">/</span>
          <Link href={`/admin/conferences/${id}`} className="text-sm text-neutral-500">{conference?.title || "..."}</Link>
          <span className="text-neutral-300">/</span>
          <span className="text-sm font-medium text-neutral-900 dark:text-white">Prameyam (Motions)</span>
        </div>
      </header>

      <main className="flex-1 p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-3">
          <h1 className="text-lg font-semibold text-neutral-900 dark:text-white mb-4">Motions</h1>
          {motions.length === 0 ? (
            <div className="rounded-xl border-2 border-dashed p-8 text-center">
              <p className="text-sm text-neutral-500">No motions raised yet.</p>
            </div>
          ) : (
            motions.map((m: any) => (
              <div key={m._id} className={`rounded-xl border bg-white p-4 dark:bg-neutral-900 dark:border-neutral-700 ${selectedMotion === m._id ? "ring-2 ring-red-500" : ""}`}>
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0" onClick={() => loadSuggestions(m._id)}>
                    <div className="flex items-center gap-2">
                      <h3 className="font-medium text-sm text-neutral-900 dark:text-white truncate">{m.title}</h3>
                      <span className={`text-xs rounded-full px-2 py-0.5 ${statusColors[m.status] || ""}`}>{m.status.replace(/_/g, " ")}</span>
                    </div>
                    <p className="text-xs text-neutral-500 mt-1">
                      {m.committee?.name || "Committee"} · {new Date(m.createdAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 ml-4">
                    {m.status === "submitted" && (
                      <button onClick={() => handleAction(m._id, "start_discussion")} className="text-xs bg-amber-600 text-white rounded-md px-2 py-1 hover:bg-amber-700">Discuss</button>
                    )}
                    {m.status === "discussing" && (
                      <div className="flex gap-1">
                        <button onClick={() => handleAction(m._id, "resolve", "passed")} className="text-xs bg-green-600 text-white rounded-md px-2 py-1 hover:bg-green-700">Pass</button>
                        <button onClick={() => handleAction(m._id, "resolve", "failed")} className="text-xs bg-red-600 text-white rounded-md px-2 py-1 hover:bg-red-700">Fail</button>
                        <button onClick={() => handleAction(m._id, "resolve", "passed_with_amendments")} className="text-xs bg-blue-600 text-white rounded-md px-2 py-1 hover:bg-blue-700">Amend</button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-neutral-900 dark:text-white">
            Suggestions {selectedMotion ? `(${suggestions.length})` : ""}
          </h2>
          {!selectedMotion ? (
            <p className="text-sm text-neutral-500">Click a motion to view suggestions.</p>
          ) : suggestions.length === 0 ? (
            <p className="text-sm text-neutral-500">No suggestions yet.</p>
          ) : (
            suggestions.map((s: any) => (
              <div key={s._id} className="rounded-lg border bg-white p-3 dark:bg-neutral-900 dark:border-neutral-700">
                <p className="text-xs text-neutral-500 mb-1">{s.submittedBy?.name || "Anonymous"}</p>
                <p className="text-sm text-neutral-900 dark:text-white truncate">{s.encryptedContent?.slice(0, 80)}...</p>
                <div className="flex items-center gap-2 mt-2">
                  <span className={`text-xs rounded-full px-2 py-0.5 ${s.status === "private" ? "bg-neutral-100 text-neutral-500" : s.status === "approved" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
                    {s.status}
                  </span>
                  {s.status === "private" && (
                    <button onClick={() => approveSuggestion(s._id)} className="text-xs text-green-600 hover:text-green-700">Approve</button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </main>
    </div>
  )
}
