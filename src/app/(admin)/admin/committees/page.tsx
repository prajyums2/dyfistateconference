"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"

interface Committee {
  _id: string
  name: string
  level: string
  parent: string | null
  children: string[]
  isActive: boolean
}

export default function CommitteesPage() {
  const [committees, setCommittees] = useState<Committee[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editId, setEditId] = useState<string | null>(null)
  const [name, setName] = useState("")
  const [level, setLevel] = useState("state")
  const [parent, setParent] = useState("")

  const LEVELS = ["central", "state", "district", "block", "mekhala"]

  useEffect(() => {
    fetchCommittees()
  }, [])

  async function fetchCommittees() {
    const res = await fetch("/api/committees")
    const data = await res.json()
    setCommittees(data)
    setLoading(false)
  }

  function resetForm() {
    setName("")
    setLevel("state")
    setParent("")
    setEditId(null)
    setShowForm(false)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const body = { name, level, parent: parent || null }

    if (editId) {
      await fetch(`/api/committees/${editId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })
    } else {
      await fetch("/api/committees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })
    }

    resetForm()
    fetchCommittees()
  }

  async function deleteCommittee(id: string) {
    if (!confirm("Delete this committee?")) return
    await fetch(`/api/committees/${id}`, { method: "DELETE" })
    fetchCommittees()
  }

  function editCommittee(c: Committee) {
    setName(c.name)
    setLevel(c.level)
    setParent(c.parent || "")
    setEditId(c._id)
    setShowForm(true)
  }

  function getParentName(id: string | null): string {
    if (!id) return "—"
    const p = committees.find((c) => c._id === id)
    return p ? p.name : "—"
  }

  const grouped = committees.reduce<Record<string, Committee[]>>((acc, c) => {
    if (!acc[c.level]) acc[c.level] = []
    acc[c.level].push(c)
    return acc
  }, {})

  if (loading) {
    return (
      <div className="flex-1 p-6">
        <p className="text-neutral-500">Loading committees...</p>
      </div>
    )
  }

  return (
    <div className="flex-1 flex flex-col">
      <header className="border-b bg-white dark:bg-neutral-950">
        <div className="flex h-14 items-center justify-between px-6">
          <div>
            <h1 className="text-lg font-semibold text-neutral-900 dark:text-white">Committees</h1>
            <p className="text-xs text-neutral-500">Manage the DYFI organizational hierarchy</p>
          </div>
          <Button onClick={() => { resetForm(); setShowForm(!showForm) }}>
            {showForm ? "Cancel" : "Add Committee"}
          </Button>
        </div>
      </header>

      <main className="flex-1 p-6">
        {showForm && (
          <form onSubmit={handleSubmit} className="max-w-md mb-8 rounded-xl border bg-white p-5 dark:bg-neutral-900 dark:border-neutral-700 space-y-4">
            <h2 className="font-semibold text-neutral-900 dark:text-white">
              {editId ? "Edit Committee" : "New Committee"}
            </h2>
            <div>
              <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">Name</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="block w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm focus:border-red-500 focus:ring-2 focus:ring-red-500/20 focus:outline-hidden dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">Level</label>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                className="block w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm focus:border-red-500 focus:ring-2 focus:ring-red-500/20 focus:outline-hidden dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
              >
                {LEVELS.map((l) => (
                  <option key={l} value={l} className="capitalize">{l}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">Parent (optional)</label>
              <select
                value={parent}
                onChange={(e) => setParent(e.target.value)}
                className="block w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm focus:border-red-500 focus:ring-2 focus:ring-red-500/20 focus:outline-hidden dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
              >
                <option value="">None (top-level)</option>
                {committees.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name} ({c.level})
                  </option>
                ))}
              </select>
            </div>
            <div className="flex gap-3">
              <Button type="submit">{editId ? "Update" : "Create"}</Button>
              <Button type="button" variant="ghost" onClick={resetForm}>Cancel</Button>
            </div>
          </form>
        )}

        {LEVELS.map((level) => {
          const items = grouped[level] || []
          if (items.length === 0 && showForm) return null
          return (
            <div key={level} className="mb-8">
              <h2 className="text-sm font-medium text-neutral-500 uppercase tracking-wider mb-3">
                {level.charAt(0).toUpperCase() + level.slice(1)}
              </h2>
              <div className="space-y-2">
                {items.length === 0 ? (
                  <p className="text-sm text-neutral-400 italic">No committees at this level yet.</p>
                ) : (
                  items.map((c) => (
                    <div
                      key={c._id}
                      className="flex items-center justify-between rounded-lg border bg-white px-4 py-3 dark:bg-neutral-900 dark:border-neutral-700"
                    >
                      <div>
                        <span className="font-medium text-sm text-neutral-900 dark:text-white">{c.name}</span>
                        {c.parent && (
                          <span className="ml-2 text-xs text-neutral-400">
                            ← {getParentName(c.parent)}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {c.children.length > 0 && (
                          <span className="text-xs text-neutral-400">{c.children.length} sub-committees</span>
                        )}
                        <button
                          onClick={() => editCommittee(c)}
                          className="text-xs font-medium text-red-600 hover:text-red-700"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => deleteCommittee(c._id)}
                          className="text-xs text-neutral-400 hover:text-red-600"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )
        })}
      </main>
    </div>
  )
}
