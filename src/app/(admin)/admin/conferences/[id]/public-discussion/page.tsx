"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"

export default function PublicDiscussionPage({ params }: { params: Promise<{ id: string }> }) {
  const [id, setId] = useState("")
  const [conference, setConference] = useState<any>(null)
  const [speeches, setSpeeches] = useState<any[]>([])
  const [delegations, setDelegations] = useState<any[]>([])
  const [saving, setSaving] = useState(false)

  const [selDel, setSelDel] = useState("")
  const [selDelName, setSelDelName] = useState("")
  const [selDelegate, setSelDelegate] = useState("")
  const [selDelegateName, setSelDelegateName] = useState("")
  const [topic, setTopic] = useState("state_report")

  useEffect(() => { params.then((p) => setId(p.id)) }, [params])

  function load() {
    if (!id) return
    fetch(`/api/conferences/${id}`).then((r) => r.json()).then(setConference)
    fetch(`/api/conferences/${id}/speeches`).then((r) => r.json()).then(setSpeeches)
    fetch(`/api/conferences/${id}/delegations`).then((r) => r.json()).then(setDelegations)
  }
  useEffect(() => { load() }, [id])

  async function addSpeaker() {
    if (!selDel || !selDelegate) return
    setSaving(true)
    await fetch(`/api/conferences/${id}/speeches`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        delegationId: selDel,
        delegateId: selDelegate,
        delegateName: selDelegateName,
        delegationName: selDelName,
        topic,
      }),
    })
    setSaving(false)
    setSelDel(""); setSelDelegate(""); setSelDelName(""); setSelDelegateName("")
    load()
  }

  async function removeSpeaker(speechId: string) {
    await fetch(`/api/conferences/${id}/speeches?speechId=${speechId}`, { method: "DELETE" })
    load()
  }

  const topicLabel: Record<string, string> = {
    state_report: "State Committee Report",
    upper_report: "Upper Committee Report",
    general: "General",
  }

  return (
    <div className="flex-1 flex flex-col">
      <header className="border-b bg-white dark:bg-neutral-950">
        <div className="flex h-14 items-center gap-3 px-6">
          <Link href="/admin" className="text-sm text-neutral-500">Conferences</Link>
          <span className="text-neutral-300">/</span>
          <Link href={`/admin/conferences/${id}`} className="text-sm text-neutral-500">{conference?.title || "..."}</Link>
          <span className="text-neutral-300">/</span>
          <span className="text-sm font-medium text-neutral-900 dark:text-white">Public Discussion</span>
        </div>
      </header>

      <main className="flex-1 p-6 max-w-3xl">
        <h1 className="text-lg font-semibold text-neutral-900 mb-1 dark:text-white">Public Discussion</h1>
        <p className="text-sm text-neutral-500 mb-6">One delegate per delegation raises issues in the reports</p>

        <div className="rounded-xl border bg-white p-5 mb-6 dark:bg-neutral-900 dark:border-neutral-700 space-y-3">
          <h2 className="text-sm font-semibold text-neutral-700 dark:text-neutral-300">Add Speaker</h2>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-neutral-500 block mb-1">Delegation</label>
              <select value={selDel} onChange={(e) => {
                const d = delegations.find((d) => d._id === e.target.value)
                setSelDel(e.target.value)
                setSelDelName(d?.name || "")
              }} className="w-full rounded-lg border px-3 py-2 text-sm focus:border-red-500 focus:outline-hidden dark:bg-neutral-800 dark:border-neutral-700">
                <option value="">Select delegation</option>
                {delegations.map((d: any) => (
                  <option key={d._id} value={d._id}>{d.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs text-neutral-500 block mb-1">Topic</label>
              <select value={topic} onChange={(e) => setTopic(e.target.value)}
                className="w-full rounded-lg border px-3 py-2 text-sm focus:border-red-500 focus:outline-hidden dark:bg-neutral-800 dark:border-neutral-700">
                <option value="state_report">State Committee Report</option>
                <option value="upper_report">Upper Committee Report</option>
                <option value="general">General</option>
              </select>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <input type="text" value={selDelegateName} onChange={(e) => setSelDelegateName(e.target.value)}
              placeholder="Delegate name" className="flex-1 rounded-lg border px-3 py-2 text-sm focus:border-red-500 focus:outline-hidden dark:bg-neutral-800 dark:border-neutral-700" />
            <input type="text" value={selDelegate} onChange={(e) => setSelDelegate(e.target.value)}
              placeholder="User ID (if exists)" className="flex-1 rounded-lg border px-3 py-2 text-sm focus:border-red-500 focus:outline-hidden dark:bg-neutral-800 dark:border-neutral-700" />
            <Button type="button" size="sm" onClick={addSpeaker} disabled={saving || !selDel || !selDelegateName}>
              {saving ? "Adding..." : "Add Speaker"}
            </Button>
          </div>
        </div>

        <div className="space-y-2">
          {speeches.length === 0 && (
            <div className="rounded-xl border-2 border-dashed p-8 text-center">
              <p className="text-sm text-neutral-500">No speakers registered yet.</p>
            </div>
          )}
          {speeches.map((s, i) => (
            <div key={s._id} className="rounded-xl border bg-white p-4 dark:bg-neutral-900 dark:border-neutral-700 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-neutral-100 text-xs flex items-center justify-center font-medium text-neutral-600">{i + 1}</span>
                  <span className="text-sm font-medium text-neutral-900 dark:text-white">{s.delegateName}</span>
                  <span className="text-xs text-neutral-400">({s.delegationName})</span>
                </div>
                <p className="text-xs text-neutral-500 mt-0.5 ml-8">
                  Topic: <span className="font-medium">{topicLabel[s.topic] || s.topic}</span>
                </p>
              </div>
              <button onClick={() => removeSpeaker(s._id)} className="text-xs text-red-600 hover:text-red-700">Remove</button>
            </div>
          ))}
        </div>
      </main>
    </div>
  )
}
