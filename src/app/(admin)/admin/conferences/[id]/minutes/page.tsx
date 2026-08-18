"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"

export default function MinutesPage({ params }: { params: Promise<{ id: string }> }) {
  const [id, setId] = useState("")
  const [conference, setConference] = useState<any>(null)
  const [entries, setEntries] = useState<any[]>([])
  const [stages, setStages] = useState<any[]>([])
  const [content, setContent] = useState("")
  const [stage, setStage] = useState("")
  const [saving, setSaving] = useState(false)

  useEffect(() => { params.then((p) => setId(p.id)) }, [params])

  function load() {
    if (!id) return
    fetch(`/api/conferences/${id}`).then((r) => r.json()).then(setConference)
    fetch(`/api/conferences/${id}/minutes`).then((r) => r.json()).then(setEntries)
    fetch(`/api/conferences/${id}/stage`).then((r) => r.json()).then((d) => setStages(d.stages || []))
  }
  useEffect(() => { load() }, [id])

  async function addEntry(e: React.FormEvent) {
    e.preventDefault()
    if (!content.trim() || !stage) return
    setSaving(true)
    await fetch(`/api/conferences/${id}/minutes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stage, content: content.trim() }),
    })
    setSaving(false)
    setContent("")
    load()
  }

  return (
    <div className="flex-1 flex flex-col">
      <header className="border-b bg-white dark:bg-neutral-950">
        <div className="flex h-14 items-center gap-3 px-6">
          <Link href="/admin" className="text-sm text-neutral-500">Conferences</Link>
          <span className="text-neutral-300">/</span>
          <Link href={`/admin/conferences/${id}`} className="text-sm text-neutral-500">{conference?.title || "..."}</Link>
          <span className="text-neutral-300">/</span>
          <span className="text-sm font-medium text-neutral-900 dark:text-white">Minutes</span>
        </div>
      </header>

      <main className="flex-1 p-6 max-w-3xl">
        <h1 className="text-lg font-semibold text-neutral-900 mb-1 dark:text-white">Conference Minutes</h1>
        <p className="text-sm text-neutral-500 mb-6">Minutes committee records the proceedings</p>

        <form onSubmit={addEntry} className="rounded-xl border bg-white p-5 mb-6 dark:bg-neutral-900 dark:border-neutral-700 space-y-3">
          <div>
            <label className="text-xs text-neutral-500 block mb-1">Agenda Stage</label>
            <select value={stage} onChange={(e) => setStage(e.target.value)}
              className="w-full rounded-lg border px-3 py-2 text-sm focus:border-red-500 focus:outline-hidden dark:bg-neutral-800 dark:border-neutral-700">
              <option value="">Select stage</option>
              {stages.map((s: any) => (
                <option key={s.id} value={s.id}>{s.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-neutral-500 block mb-1">Minutes Content</label>
            <textarea value={content} onChange={(e) => setContent(e.target.value)} rows={4}
              placeholder="Record the proceedings of this stage..."
              className="w-full rounded-lg border px-3 py-2 text-sm focus:border-red-500 focus:outline-hidden dark:bg-neutral-800 dark:border-neutral-700" />
          </div>
          <div className="flex justify-end">
            <Button type="submit" disabled={saving || !content.trim() || !stage}>
              {saving ? "Saving..." : "Add Entry"}
            </Button>
          </div>
        </form>

        <div className="space-y-3">
          {entries.length === 0 && (
            <div className="rounded-xl border-2 border-dashed p-8 text-center">
              <p className="text-sm text-neutral-500">No minutes recorded yet.</p>
            </div>
          )}
          {entries.map((e) => (
            <div key={e._id} className="rounded-xl border bg-white p-4 dark:bg-neutral-900 dark:border-neutral-700">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-neutral-500 bg-neutral-100 dark:bg-neutral-800 rounded-full px-2 py-0.5">
                  {stages.find((s: any) => s.id === e.stage)?.label || e.stage}
                </span>
                <span className="text-xs text-neutral-400">{new Date(e.timestamp).toLocaleString("en-IN")}</span>
              </div>
              <p className="text-sm text-neutral-700 dark:text-neutral-300 whitespace-pre-wrap">{e.content}</p>
              <p className="text-xs text-neutral-400 mt-2">— {e.recordedBy?.name || "Unknown"}</p>
            </div>
          ))}
        </div>
      </main>
    </div>
  )
}
