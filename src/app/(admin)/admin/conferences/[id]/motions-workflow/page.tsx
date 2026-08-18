"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"

export default function MotionsWorkflowPage({ params }: { params: Promise<{ id: string }> }) {
  const [id, setId] = useState("")
  const [conference, setConference] = useState<any>(null)
  const [motions, setMotions] = useState<any[]>([])

  const [showDraft, setShowDraft] = useState(false)
  const [title, setTitle] = useState("")
  const [desc, setDesc] = useState("")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")

  const [amendText, setAmendText] = useState("")
  const [amendName, setAmendName] = useState("")

  const [editId, setEditId] = useState<string | null>(null)
  const [editTitle, setEditTitle] = useState("")
  const [editDesc, setEditDesc] = useState("")

  useEffect(() => { params.then((p) => setId(p.id)) }, [params])

  function load() {
    if (!id) return
    fetch(`/api/conferences/${id}`).then((r) => r.json()).then(setConference)
    fetch(`/api/motions?conferenceId=${id}`).then((r) => r.json()).then(setMotions)
  }
  useEffect(() => { load() }, [id])

  async function action(motionId: string, body: any) {
    const res = await fetch(`/api/motions/${motionId}/resolve`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
    if (res.ok) load()
    else { const d = await res.json(); setError(d.error || "Failed") }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim() || !desc.trim()) return
    setSaving(true)
    const res = await fetch(`/api/motions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ conference: id, title: title.trim(), description: desc.trim() }),
    })
    setSaving(false)
    if (res.ok) { setShowDraft(false); setTitle(""); setDesc(""); load() }
    else { const d = await res.json(); setError(d.error || "Failed") }
  }

  async function startEdit(m: any) {
    setEditId(m._id)
    setEditTitle(m.title)
    setEditDesc(m.description)
  }

  async function saveEdit() {
    if (!editId) return
    if (!editTitle.trim() || !editDesc.trim()) { setError("Title and text are required"); return }
    setSaving(true)
    const res = await fetch(`/api/motions/${editId}/resolve`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "edit", title: editTitle.trim(), description: editDesc.trim() }),
    })
    setSaving(false)
    if (res.ok) { setEditId(null); load() }
    else { const d = await res.json(); setError(d.error || "Failed to save edits") }
  }

  const statusBadge: Record<string, string> = {
    drafted: "bg-neutral-100 text-neutral-600",
    presented: "bg-blue-100 text-blue-700",
    amending: "bg-amber-100 text-amber-700",
    passed: "bg-green-100 text-green-700",
    failed: "bg-red-100 text-red-700",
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

      <main className="flex-1 p-6">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-lg font-semibold text-neutral-900 dark:text-white">Motion Workflow</h1>
          <Button type="button" size="sm" onClick={() => setShowDraft(!showDraft)}>
            {showDraft ? "Cancel" : "Draft Motion"}
          </Button>
        </div>

        {error && <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700 mb-4">{error}</div>}

        {showDraft && (
          <form onSubmit={handleCreate} className="rounded-xl border bg-white p-5 mb-6 space-y-4 dark:bg-neutral-900 dark:border-neutral-700">
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1 dark:text-neutral-300">Motion Title *</label>
              <input type="text" value={title} onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. This conference resolves to..."
                className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm focus:border-red-500 focus:outline-hidden dark:bg-neutral-800 dark:border-neutral-700 dark:text-neutral-100" />
            </div>
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1 dark:text-neutral-300">Motion Text *</label>
              <textarea value={desc} onChange={(e) => setDesc(e.target.value)} rows={5}
                placeholder="Full text of the motion..."
                className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm focus:border-red-500 focus:outline-hidden dark:bg-neutral-800 dark:border-neutral-700 dark:text-neutral-100" />
            </div>
            <div className="flex justify-end">
              <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Save Draft"}</Button>
            </div>
          </form>
        )}

        <div className="space-y-4">
          {motions.length === 0 && (
            <div className="rounded-xl border-2 border-dashed p-8 text-center">
              <p className="text-sm text-neutral-500">No motions drafted yet.</p>
            </div>
          )}
          {motions.map((m) => (
            <div key={m._id} className="rounded-xl border bg-white dark:bg-neutral-900 dark:border-neutral-700">
              <div className="px-4 py-3 border-b dark:border-neutral-700 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-neutral-900 dark:text-white">{m.title}</span>
                  <span className={`text-xs rounded-full px-2 py-0.5 capitalize ${statusBadge[m.status] || ""}`}>{m.status}</span>
                </div>
              </div>

              <div className="px-4 py-3 space-y-3">
                {editId === m._id ? (
                  <div className="rounded-lg bg-neutral-50 p-3 dark:bg-neutral-800 space-y-3">
                    <div>
                      <label className="block text-xs font-medium text-neutral-600 mb-1 dark:text-neutral-400">Motion Title *</label>
                      <input type="text" value={editTitle} onChange={(e) => setEditTitle(e.target.value)}
                        className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm focus:border-red-500 focus:outline-hidden dark:bg-neutral-900 dark:border-neutral-700 dark:text-neutral-100" />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-neutral-600 mb-1 dark:text-neutral-400">Motion Text *</label>
                      <textarea value={editDesc} onChange={(e) => setEditDesc(e.target.value)} rows={6}
                        className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm focus:border-red-500 focus:outline-hidden dark:bg-neutral-900 dark:border-neutral-700 dark:text-neutral-100" />
                    </div>
                    <div className="flex gap-2">
                      <Button type="button" size="sm" onClick={saveEdit} disabled={saving}>{saving ? "Saving..." : "Save Changes"}</Button>
                      <Button type="button" size="sm" variant="outline" onClick={() => setEditId(null)}>Cancel</Button>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-neutral-600 dark:text-neutral-400 whitespace-pre-wrap">{m.description}</p>
                )}

                {/* Action buttons based on status */}
                <div className="flex flex-wrap gap-2">
                  {["drafted", "presented", "amending"].includes(m.status) && (
                    <Button type="button" size="sm" variant="outline" onClick={() => startEdit(m)}>Edit</Button>
                  )}
                  {m.status === "drafted" && (
                    <Button type="button" size="sm" onClick={() => action(m._id, { action: "present" })}>Present Motion</Button>
                  )}
                  {m.status === "presented" && (
                    <>
                      <Button type="button" size="sm" onClick={() => action(m._id, { action: "amend" })}>Open for Amendments</Button>
                      <Button type="button" size="sm" variant="outline" onClick={() => action(m._id, { action: "finalize", result: "pass", resultSummary: "Passed" })}>Pass Motion</Button>
                      <Button type="button" size="sm" variant="outline" onClick={() => action(m._id, { action: "finalize", result: "fail", resultSummary: "Failed" })}>Fail Motion</Button>
                    </>
                  )}
                </div>

                {/* Amendments section */}
                {(m.status === "amending") && (
                  <div className="rounded-lg bg-neutral-50 p-3 dark:bg-neutral-800 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">Amendments</span>
                      <button onClick={() => {
                        const text = prompt("Amendment text:")
                        const name = prompt("Proposer name:")
                        if (text && name) action(m._id, { action: "add_amendment", text, proposedByName: name, proposedBy: "000000000000000000000000" })
                      }} className="text-xs text-blue-600 underline">+ Add</button>
                    </div>
                    {m.amendments?.length === 0 && <p className="text-xs text-neutral-400">No amendments submitted</p>}
                    {m.amendments?.map((a: any) => (
                      <div key={a._id} className="flex items-center justify-between text-xs bg-white rounded p-2 dark:bg-neutral-700">
                        <div>
                          <span className="text-neutral-700 dark:text-neutral-300">{a.text}</span>
                          <span className="text-neutral-400 ml-2">— {a.proposedByName}</span>
                          {a.proposedByCommittee && <span className="text-neutral-400"> · {a.proposedByCommittee}</span>}
                        </div>
                        <div className="flex gap-1">
                          {a.status === "pending" && m.status === "amending" && (
                            <>
                              <button onClick={() => action(m._id, { action: "resolve_amendment", amendmentId: a._id, resolution: "accept" })}
                                className="text-green-600 hover:text-green-700">Accept</button>
                              <button onClick={() => action(m._id, { action: "resolve_amendment", amendmentId: a._id, resolution: "reject" })}
                                className="text-red-600 hover:text-red-700">Reject</button>
                            </>
                          )}
                          <span className={`${a.status === "accepted" ? "text-green-600" : "text-red-600"} ml-1`}>{a.status}</span>
                        </div>
                      </div>
                    ))}
                    {m.status === "amending" && (
                      <div className="flex flex-wrap justify-end gap-2">
                        <Button type="button" size="sm" variant="outline"
                          onClick={() => action(m._id, { action: "finalize", result: "pass", resultSummary: "Passed after amendment discussion" })}>
                          Close Amendments & Pass
                        </Button>
                        <Button type="button" size="sm" variant="outline"
                          onClick={() => action(m._id, { action: "finalize", result: "fail", resultSummary: "Failed after amendment discussion" })}>
                          Close Amendments & Fail
                        </Button>
                      </div>
                    )}
                  </div>
                )}

                {/* Result for finalized motions */}
                {(m.status === "passed" || m.status === "failed") && (
                  <div className={`rounded-lg p-3 ${m.status === "passed" ? "bg-green-50 border border-green-200" : "bg-red-50 border border-red-200"}`}>
                    <p className="text-sm font-medium">{m.status === "passed" ? "Passed" : "Failed"}</p>
                    {m.resultSummary && <p className="text-xs text-neutral-500 mt-1">{m.resultSummary}</p>}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  )
}
