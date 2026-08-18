"use client"

import { useState, useEffect, useRef } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"

const BLOCK_TYPES = [
  { value: "introduction", label: "Introduction", color: "bg-blue-100 text-blue-700", icon: "📋" },
  { value: "report_to_delegates", label: "Report to Delegates", color: "bg-purple-100 text-purple-700", icon: "📑" },
  { value: "committee_report", label: "Committee Report", color: "bg-amber-100 text-amber-700", icon: "📊" },
  { value: "discussion", label: "Discussion", color: "bg-green-100 text-green-700", icon: "💬" },
  { value: "prameyam_slot", label: "Prameyam (Motion)", color: "bg-red-100 text-red-700", icon: "⚖️" },
  { value: "committee_proposal", label: "Committee Proposal", color: "bg-indigo-100 text-indigo-700", icon: "📝" },
  { value: "break", label: "Break", color: "bg-neutral-100 text-neutral-600", icon: "☕" },
  { value: "closing", label: "Closing", color: "bg-rose-100 text-rose-700", icon: "🎯" },
  { value: "custom", label: "Custom", color: "bg-neutral-100 text-neutral-600", icon: "📌" },
]

function getDuration(start: string, end: string): number {
  return Math.round((new Date(end).getTime() - new Date(start).getTime()) / 60000)
}

function formatTime(d: string) {
  return new Date(d).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })
}

function addMinutes(d: string, m: number) {
  return new Date(new Date(d).getTime() + m * 60000).toISOString()
}

export default function AgendaPlannerPage({ params }: { params: Promise<{ id: string }> }) {
  const [id, setId] = useState("")
  const [conference, setConference] = useState<any>(null)
  const [items, setItems] = useState<any[]>([])
  const [showForm, setShowForm] = useState(false)
  const [editId, setEditId] = useState<string | null>(null)
  const [type, setType] = useState("introduction")
  const [title, setTitle] = useState("")
  const [desc, setDesc] = useState("")
  const [speaker, setSpeaker] = useState("")
  const [location, setLocation] = useState("")
  const [day, setDay] = useState(1)
  const [startTime, setStartTime] = useState("")
  const [duration, setDuration] = useState(30)
  const [dragIdx, setDragIdx] = useState<number | null>(null)
  const [dragDay, setDragDay] = useState<number | null>(null)
  const [smartMode, setSmartMode] = useState(true)

  const dayRefs = useRef<Record<number, HTMLDivElement | null>>({})

  useEffect(() => { params.then((p) => setId(p.id)) }, [params])
  useEffect(() => {
    if (!id) return
    fetch(`/api/conferences/${id}`).then((r) => r.json()).then(setConference)
    loadItems()
  }, [id])

  function loadItems() {
    fetch(`/api/agenda?conferenceId=${id}`).then((r) => r.json()).then(setItems)
  }

  function resetForm() {
    setType("introduction"); setTitle(""); setDesc(""); setSpeaker(""); setLocation("")
    setDay(1); setStartTime(""); setDuration(30); setEditId(null); setShowForm(false)
  }

  function editItem(item: any) {
    setType(item.type); setTitle(item.title); setDesc(item.description || "")
    setSpeaker(item.speaker || ""); setLocation(item.location || "")
    setDay(item.day); setStartTime(item.startTime?.slice(0, 16) || "")
    setDuration(getDuration(item.startTime, item.endTime))
    setEditId(item._id); setShowForm(true)
  }

  function getNextStartTime(dayNum: number): string {
    const dayItems = items.filter((i: any) => i.day === dayNum).sort((a: any, b: any) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())
    if (dayItems.length === 0) {
      const base = conference?.startDate ? new Date(conference.startDate) : new Date()
      base.setHours(dayNum === 1 ? 9 : 9, 0, 0, 0)
      if (dayNum > 1) base.setDate(base.getDate() + dayNum - 1)
      return base.toISOString().slice(0, 16)
    }
    return new Date(new Date(dayItems[dayItems.length - 1].endTime).getTime() + 5 * 60000).toISOString().slice(0, 16)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!startTime) return
    const endTime = addMinutes(startTime, duration)
    const body = { conference: id, type, title, description: desc, speaker, location, day, startTime: new Date(startTime).toISOString(), endTime, order: items.filter((i: any) => i.day === day).length + 1 }
    const url = editId ? `/api/agenda/${editId}` : "/api/agenda"
    const method = editId ? "PUT" : "POST"
    await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
    resetForm(); loadItems()
  }

  async function deleteItem(itemId: string) {
    await fetch(`/api/agenda/${itemId}`, { method: "DELETE" })
    loadItems()
  }

  async function markStarted(itemId: string) {
    await fetch(`/api/agenda/${itemId}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ actualStartTime: new Date().toISOString() }) })
    loadItems()
  }

  async function markCompleted(itemId: string) {
    await fetch(`/api/agenda/${itemId}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ actualEndTime: new Date().toISOString() }) })
    loadItems()
  }

  async function reorder(dayNum: number, fromIdx: number, toIdx: number) {
    const dayItems = items.filter((i: any) => i.day === dayNum).sort((a: any, b: any) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())
    const [moved] = dayItems.splice(fromIdx, 1)
    dayItems.splice(toIdx, 0, moved)

    // Auto-calculate times
    if (smartMode && dayItems.length > 0) {
      let currentStart = new Date(dayItems[0].startTime).getTime()
      for (const item of dayItems) {
        const dur = getDuration(item.startTime, item.endTime)
        const newStart = new Date(currentStart).toISOString()
        const newEnd = new Date(currentStart + dur * 60000).toISOString()
        await fetch(`/api/agenda/${item._id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ startTime: newStart, endTime: newEnd, order: dayItems.indexOf(item) + 1 }),
        })
        currentStart = currentStart + dur * 60000 + 5 * 60000 // 5 min gap between items
      }
    }
    loadItems()
  }

  async function smartArrange(dayNum: number) {
    const dayItems = items.filter((i: any) => i.day === dayNum).sort((a: any, b: any) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())
    if (dayItems.length === 0) return
    let currentStart = new Date(dayItems[0].startTime).getTime()
    for (const item of dayItems) {
      const dur = getDuration(item.startTime, item.endTime)
      const newStart = new Date(currentStart).toISOString()
      const newEnd = new Date(currentStart + dur * 60000).toISOString()
      await fetch(`/api/agenda/${item._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ startTime: newStart, endTime: newEnd, order: dayItems.indexOf(item) + 1 }),
      })
      currentStart = currentStart + dur * 60000 + 5 * 60000
    }
    loadItems()
  }

  const days = [...new Set(items.map((i: any) => i.day))].sort()

  function onDragStart(i: number, dayNum: number) { setDragIdx(i); setDragDay(dayNum) }
  function onDragOver(e: React.DragEvent, i: number) {
    e.preventDefault()
    if (dragIdx !== null && dragIdx !== i && dragDay !== null) {
      reorder(dragDay, dragIdx, i)
      setDragIdx(i)
    }
  }
  function onDragEnd() { setDragIdx(null); setDragDay(null) }

  const typeMeta = (t: string) => BLOCK_TYPES.find((b) => b.value === t) || BLOCK_TYPES[8]

  return (
    <div className="flex-1 flex flex-col">
      <header className="border-b bg-white dark:bg-neutral-950">
        <div className="flex h-14 items-center gap-3 px-6">
          <Link href="/admin" className="text-sm text-neutral-500">Conferences</Link>
          <span className="text-neutral-300">/</span>
          <Link href={`/admin/conferences/${id}`} className="text-sm text-neutral-500">{conference?.title || "..."}</Link>
          <span className="text-neutral-300">/</span>
          <span className="text-sm font-medium text-neutral-900 dark:text-white">Smart Agenda</span>
        </div>
      </header>

      <main className="flex-1 p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <h1 className="text-lg font-semibold text-neutral-900 dark:text-white">Smart Agenda Planner</h1>
            <label className="flex items-center gap-1.5 text-xs text-neutral-500">
              <input type="checkbox" checked={smartMode} onChange={(e) => setSmartMode(e.target.checked)} className="rounded" />
              Auto-time on reorder
            </label>
          </div>
          <Button onClick={() => { setStartTime(getNextStartTime(1)); setShowForm(!showForm) }}>
            {showForm ? "Cancel" : "+ Add Block"}
          </Button>
        </div>

        {showForm && (
          <form onSubmit={handleSubmit} className="max-w-2xl mb-8 rounded-xl border bg-white p-5 dark:bg-neutral-900 dark:border-neutral-700 space-y-4">
            <h2 className="font-semibold text-sm">{editId ? "Edit Block" : "New Agenda Block"}</h2>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1 text-neutral-600">Type</label>
                <select value={type} onChange={(e) => setType(e.target.value)}
                  className="block w-full rounded-lg border px-3 py-2 text-sm focus:border-red-500 focus:outline-hidden dark:bg-neutral-800 dark:border-neutral-700">
                  {BLOCK_TYPES.map((bt) => <option key={bt.value} value={bt.value}>{bt.icon} {bt.label}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1 text-neutral-600">Day</label>
                <input type="number" min={1} value={day} onChange={(e) => setDay(parseInt(e.target.value) || 1)}
                  className="block w-full rounded-lg border px-3 py-2 text-sm focus:border-red-500 focus:outline-hidden dark:bg-neutral-800 dark:border-neutral-700" />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1 text-neutral-600">Duration (min)</label>
                <input type="number" min={5} value={duration} onChange={(e) => setDuration(parseInt(e.target.value) || 30)}
                  className="block w-full rounded-lg border px-3 py-2 text-sm focus:border-red-500 focus:outline-hidden dark:bg-neutral-800 dark:border-neutral-700" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1 text-neutral-600">Title</label>
              <input value={title} onChange={(e) => setTitle(e.target.value)}
                className="block w-full rounded-lg border px-3 py-2 text-sm focus:border-red-500 focus:outline-hidden dark:bg-neutral-800 dark:border-neutral-700" required />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1 text-neutral-600">Description</label>
              <textarea value={desc} onChange={(e) => setDesc(e.target.value)} rows={2}
                className="block w-full rounded-lg border px-3 py-2 text-sm focus:border-red-500 focus:outline-hidden dark:bg-neutral-800 dark:border-neutral-700" />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1 text-neutral-600">Start Time</label>
                <input type="datetime-local" value={startTime} onChange={(e) => setStartTime(e.target.value)}
                  className="block w-full rounded-lg border px-3 py-2 text-sm focus:border-red-500 focus:outline-hidden dark:bg-neutral-800 dark:border-neutral-700" required />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1 text-neutral-600">Speaker</label>
                <input value={speaker} onChange={(e) => setSpeaker(e.target.value)}
                  className="block w-full rounded-lg border px-3 py-2 text-sm focus:border-red-500 focus:outline-hidden dark:bg-neutral-800 dark:border-neutral-700" />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1 text-neutral-600">Location</label>
                <input value={location} onChange={(e) => setLocation(e.target.value)}
                  className="block w-full rounded-lg border px-3 py-2 text-sm focus:border-red-500 focus:outline-hidden dark:bg-neutral-800 dark:border-neutral-700" />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={resetForm}>Cancel</Button>
              <Button type="submit" size="sm">{editId ? "Update" : "Add to Agenda"}</Button>
            </div>
          </form>
        )}

        {days.length === 0 ? (
          <div className="rounded-xl border-2 border-dashed p-12 text-center">
            <p className="text-sm text-neutral-500">No agenda items yet.</p>
            <p className="text-xs text-neutral-400 mt-1">Drag items to reorder — times auto-adjust.</p>
          </div>
        ) : (
          <div className="space-y-6">
            {days.map((dayNum) => {
              const dayItems = items.filter((i: any) => i.day === dayNum)
                .sort((a: any, b: any) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())
              return (
                <div key={dayNum} ref={(el) => { dayRefs.current[dayNum] = el }}>
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="text-sm font-medium text-neutral-500 uppercase tracking-wider">Day {dayNum} — {new Date(dayItems[0]?.startTime || conference?.startDate).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}</h2>
                    <div className="flex gap-2">
                      <button onClick={() => { setDay(dayNum); setStartTime(getNextStartTime(dayNum)); setShowForm(true) }} className="text-xs text-blue-600 underline">+ Add</button>
                      <button onClick={() => smartArrange(dayNum)} className="text-xs text-neutral-500 underline">Smart Arrange</button>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    {dayItems.map((item, idx) => {
                      const meta = typeMeta(item.type)
                      return (
                        <div key={item._id}
                          draggable
                          onDragStart={() => onDragStart(idx, dayNum)}
                          onDragOver={(e) => onDragOver(e, idx)}
                          onDragEnd={onDragEnd}
                          className={`rounded-xl border bg-white p-3.5 cursor-grab active:cursor-grabbing hover:shadow-sm transition-all dark:bg-neutral-900 dark:border-neutral-700 ${item.actualEndTime ? "opacity-60" : ""} ${dragIdx === idx ? "shadow-md ring-2 ring-red-200" : ""}`}
                        >
                          <div className="flex items-start gap-3">
                            {/* Time column */}
                            <div className="text-right min-w-[70px] flex-shrink-0">
                              <div className="text-xs font-medium text-neutral-700 dark:text-neutral-300">{formatTime(item.startTime)}</div>
                              <div className="text-[10px] text-neutral-400">{getDuration(item.startTime, item.endTime)}min</div>
                              <div className="text-[10px] text-neutral-300">—</div>
                              <div className="text-xs font-medium text-neutral-700 dark:text-neutral-300">{formatTime(item.endTime)}</div>
                            </div>

                            {/* Timeline dot */}
                            <div className="flex flex-col items-center pt-1.5">
                              <div className={`w-2.5 h-2.5 rounded-full ${item.actualEndTime ? "bg-green-500" : item.actualStartTime ? "bg-amber-500" : "bg-neutral-300"}`} />
                              <div className="w-0.5 h-full min-h-[2.5rem] bg-neutral-200 dark:bg-neutral-700" />
                            </div>

                            {/* Content */}
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="text-xs">{meta.icon}</span>
                                <span className={`text-[10px] rounded-full px-1.5 py-0.5 font-medium ${meta.color}`}>{meta.label}</span>
                                {item.actualEndTime && <span className="text-[10px] text-green-600">✓ Done</span>}
                                {item.actualStartTime && !item.actualEndTime && <span className="text-[10px] text-amber-600">● Live</span>}
                              </div>
                              <h3 className="text-sm font-medium text-neutral-900 mt-0.5 dark:text-white">{item.title}</h3>
                              {item.description && <p className="text-xs text-neutral-500 mt-0.5 line-clamp-1">{item.description}</p>}
                              <div className="flex items-center gap-3 text-[10px] text-neutral-400 mt-1">
                                {item.speaker && <span>🎤 {item.speaker}</span>}
                                {item.location && <span>📍 {item.location}</span>}
                              </div>
                              {item.actualStartTime && !item.actualEndTime && (
                                <div className="mt-1.5">
                                  <div className="h-1.5 bg-neutral-100 rounded-full overflow-hidden dark:bg-neutral-700">
                                    <div className="h-full bg-green-500 rounded-full transition-all" style={{
                                      width: `${Math.min(100, (Date.now() - new Date(item.actualStartTime).getTime()) / (new Date(item.endTime).getTime() - new Date(item.startTime).getTime()) * 100)}%`
                                    }} />
                                  </div>
                                </div>
                              )}
                            </div>

                            {/* Actions */}
                            <div className="flex items-start gap-1 flex-shrink-0">
                              {!item.actualStartTime && (
                                <button onClick={() => markStarted(item._id)} className="text-[10px] text-green-600 hover:text-green-700 px-1.5 py-0.5 rounded hover:bg-green-50">Start</button>
                              )}
                              {item.actualStartTime && !item.actualEndTime && (
                                <button onClick={() => markCompleted(item._id)} className="text-[10px] text-blue-600 hover:text-blue-700 px-1.5 py-0.5 rounded hover:bg-blue-50">End</button>
                              )}
                              <button onClick={() => editItem(item)} className="text-[10px] text-neutral-400 hover:text-neutral-600 px-1.5 py-0.5 rounded hover:bg-neutral-50">Edit</button>
                              <button onClick={() => deleteItem(item._id)} className="text-[10px] text-red-400 hover:text-red-600 px-1.5 py-0.5 rounded hover:bg-red-50">Del</button>
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </main>
    </div>
  )
}
