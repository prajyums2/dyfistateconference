"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Trash2, Bell, Pin, PinOff } from "lucide-react"

interface Notice {
  _id: string
  title: string
  body: string
  important: boolean
  pinned: boolean
  createdAt: string
}

export default function ConferenceNoticesPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const router = useRouter()
  const [id, setId] = useState<string>("")
  const [conferenceTitle, setConferenceTitle] = useState("")
  const [notices, setNotices] = useState<Notice[]>([])
  const [title, setTitle] = useState("")
  const [body, setBody] = useState("")
  const [important, setImportant] = useState(false)
  const [pinned, setPinned] = useState(false)
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)

  useEffect(() => {
    params.then((p) => {
      setId(p.id)
      fetch(`/api/conferences/${p.id}`)
        .then((r) => r.json())
        .then((c) => setConferenceTitle(c.title || ""))
        .catch(() => {})
    })
  }, [params])

  useEffect(() => {
    if (!id) return
    loadNotices()
  }, [id])

  async function loadNotices() {
    const res = await fetch(`/api/conferences/${id}/notices`)
    if (res.ok) setNotices(await res.json())
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError("")
    setLoading(true)

    const res = editingId
      ? await fetch(`/api/notices/${editingId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title, body, important, pinned }),
        })
      : await fetch(`/api/conferences/${id}/notices`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title, body, important, pinned }),
        })

    setLoading(false)
    if (!res.ok) {
      const data = await res.json()
      setError(data.error || "Failed to save notice")
      return
    }
    resetForm()
    await loadNotices()
  }

  async function togglePinned(n: Notice) {
    const res = await fetch(`/api/notices/${n._id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pinned: !n.pinned }),
    })
    if (res.ok) await loadNotices()
  }

  async function removeNotice(n: Notice) {
    if (!confirm(`Delete notice "${n.title}"?`)) return
    const res = await fetch(`/api/notices/${n._id}`, { method: "DELETE" })
    if (res.ok) await loadNotices()
  }

  function startEdit(n: Notice) {
    setEditingId(n._id)
    setTitle(n.title)
    setBody(n.body)
    setImportant(n.important)
    setPinned(n.pinned)
  }

  function resetForm() {
    setEditingId(null)
    setTitle("")
    setBody("")
    setImportant(false)
    setPinned(false)
  }

  return (
    <div className="flex-1 flex flex-col">
      <header className="border-b bg-white dark:bg-neutral-950">
        <div className="flex h-14 items-center gap-3 px-6">
          <Link href="/admin" className="text-sm text-neutral-500 hover:text-neutral-700 dark:hover:text-neutral-300">Conferences</Link>
          <span className="text-neutral-300 dark:text-neutral-600">/</span>
          <Link href={`/admin/conferences/${id}`} className="text-sm text-neutral-500 hover:text-neutral-700 dark:hover:text-neutral-300">{conferenceTitle || "Conference"}</Link>
          <span className="text-neutral-300 dark:text-neutral-600">/</span>
          <span className="text-sm font-medium text-neutral-900 dark:text-white">Notices</span>
        </div>
      </header>

      <main className="flex-1 p-6 max-w-3xl space-y-8">
        <div className="flex items-center gap-2">
          <Bell className="w-5 h-5 text-red-600" />
          <h1 className="text-xl font-bold text-neutral-900 dark:text-white">Conference Notices</h1>
        </div>

        {error && (
          <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700 dark:bg-red-900/20 dark:border-red-800 dark:text-red-400">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 rounded-xl border p-5 bg-white dark:bg-neutral-900 dark:border-neutral-700">
          <h2 className="text-sm font-semibold text-neutral-800 dark:text-neutral-200">
            {editingId ? "Edit notice" : "Post a notice"}
          </h2>

          <div>
            <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">Title</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="block w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-sm focus:border-red-500 focus:ring-2 focus:ring-red-500/20 focus:outline-hidden dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">Message</label>
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={4}
              className="block w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-sm focus:border-red-500 focus:ring-2 focus:ring-red-500/20 focus:outline-hidden dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
              required
            />
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <label className="flex items-center gap-2 cursor-pointer text-sm text-neutral-700 dark:text-neutral-300">
              <input
                type="checkbox"
                checked={important}
                onChange={(e) => setImportant(e.target.checked)}
                className="h-4 w-4 rounded border-neutral-300 text-red-600 focus:ring-red-500"
              />
              Important
            </label>
            <label className="flex items-center gap-2 cursor-pointer text-sm text-neutral-700 dark:text-neutral-300">
              <input
                type="checkbox"
                checked={pinned}
                onChange={(e) => setPinned(e.target.checked)}
                className="h-4 w-4 rounded border-neutral-300 text-red-600 focus:ring-red-500"
              />
              Pin to top
            </label>
          </div>

          <div className="flex items-center gap-3">
            <Button type="submit" disabled={loading}>
              {loading ? "Saving..." : editingId ? "Save Changes" : "Post Notice"}
            </Button>
            {editingId && (
              <button type="button" onClick={resetForm} className="text-sm font-medium text-neutral-600 hover:text-neutral-800 dark:text-neutral-400">
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="space-y-3">
          {notices.length === 0 && (
            <p className="text-sm text-neutral-500">No notices posted yet.</p>
          )}
          {notices.map((n) => (
            <div
              key={n._id}
              className={`rounded-xl border p-4 bg-white dark:bg-neutral-900 dark:border-neutral-700 ${n.pinned ? "border-neutral-400 dark:border-neutral-600" : ""}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    {n.pinned && <Pin className="w-3.5 h-3.5 text-neutral-500" />}
                    <h3 className="font-semibold text-neutral-900 dark:text-white text-sm">{n.title}</h3>
                    {n.important && (
                      <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-semibold text-red-700 uppercase dark:bg-red-900/30 dark:text-red-400">Important</span>
                    )}
                  </div>
                  <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-300 whitespace-pre-wrap">{n.body}</p>
                  <p className="mt-2 text-xs text-neutral-400">
                    {new Date(n.createdAt).toLocaleString("en-IN")}
                  </p>
                </div>
                <div className="flex items-center gap-1 flex-shrink-0">
                  <button
                    onClick={() => togglePinned(n)}
                    className="p-2 rounded-lg text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                    title={n.pinned ? "Unpin" : "Pin to top"}
                  >
                    {n.pinned ? <PinOff className="w-4 h-4" /> : <Pin className="w-4 h-4" />}
                  </button>
                  <button
                    onClick={() => startEdit(n)}
                    className="px-2 py-2 rounded-lg text-sm text-neutral-600 hover:bg-neutral-100 dark:hover:bg-neutral-800 dark:text-neutral-300"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => removeNotice(n)}
                    className="p-2 rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  )
}