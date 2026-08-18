"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"

export default function MealsPage({ params }: { params: Promise<{ id: string }> }) {
  const [id, setId] = useState("")
  const [conference, setConference] = useState<any>(null)
  const [meals, setMeals] = useState<any[]>([])
  const [committees, setCommittees] = useState<any[]>([])
  const [showForm, setShowForm] = useState(false)
  const [title, setTitle] = useState("")
  const [startTime, setStartTime] = useState("")
  const [endTime, setEndTime] = useState("")
  const [committeeSlots, setCommitteeSlots] = useState<{ committeeIds: string[]; slotStart: string; slotEnd: string }[]>([])

  useEffect(() => { params.then((p) => setId(p.id)) }, [params])

  useEffect(() => {
    if (!id) return
    fetch(`/api/conferences/${id}`).then((r) => r.json()).then(setConference)
    fetch(`/api/conferences/${id}/committees`).then((r) => r.json()).then((d) => setCommittees(d.available || []))
    loadMeals()
  }, [id])

  function loadMeals() {
    fetch(`/api/meals?conferenceId=${id}`).then((r) => r.json()).then(setMeals)
  }

  function addSlot() {
    setCommitteeSlots([...committeeSlots, { committeeIds: [], slotStart: "", slotEnd: "" }])
  }

  function updateSlot(index: number, field: string, value: any) {
    const updated = [...committeeSlots]
    updated[index] = { ...updated[index], [field]: value }
    setCommitteeSlots(updated)
  }

  function toggleCommitteeInSlot(slotIndex: number, committeeId: string) {
    const slot = committeeSlots[slotIndex]
    const ids = slot.committeeIds.includes(committeeId)
      ? slot.committeeIds.filter((id) => id !== committeeId)
      : [...slot.committeeIds, committeeId]
    updateSlot(slotIndex, "committeeIds", ids)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const slots = committeeSlots.map((s) => ({
      committees: s.committeeIds,
      slotStart: new Date(s.slotStart).toISOString(),
      slotEnd: new Date(s.slotEnd).toISOString(),
    }))

    await fetch("/api/meals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ conference: id, title, startTime: new Date(startTime).toISOString(), endTime: new Date(endTime).toISOString(), committeeSlots: slots }),
    })

    setShowForm(false)
    setTitle(""); setStartTime(""); setEndTime(""); setCommitteeSlots([])
    loadMeals()
  }

  return (
    <div className="flex-1 flex flex-col">
      <header className="border-b bg-white dark:bg-neutral-950">
        <div className="flex h-14 items-center gap-3 px-6">
          <Link href="/admin" className="text-sm text-neutral-500">Conferences</Link>
          <span className="text-neutral-300">/</span>
          <Link href={`/admin/conferences/${id}`} className="text-sm text-neutral-500">{conference?.title || "..."}</Link>
          <span className="text-neutral-300">/</span>
          <span className="text-sm font-medium text-neutral-900 dark:text-white">Meals</span>
        </div>
      </header>

      <main className="flex-1 p-6">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-lg font-semibold text-neutral-900 dark:text-white">Meal Logistics</h1>
          <Button onClick={() => setShowForm(!showForm)}>{showForm ? "Cancel" : "Add Meal"}</Button>
        </div>

        {showForm && (
          <form onSubmit={handleSubmit} className="max-w-2xl mb-8 rounded-xl border bg-white p-5 dark:bg-neutral-900 dark:border-neutral-700 space-y-4">
            <h2 className="font-semibold">New Meal</h2>
            <div>
              <label className="block text-sm font-medium mb-1 text-neutral-700 dark:text-neutral-300">Title</label>
              <input value={title} onChange={(e) => setTitle(e.target.value)} className="block w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm focus:border-red-500 focus:ring-2 focus:ring-red-500/20 focus:outline-hidden dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100" placeholder="Day 1 Lunch" required />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1 text-neutral-700 dark:text-neutral-300">Meal starts</label>
                <input type="datetime-local" value={startTime} onChange={(e) => setStartTime(e.target.value)} required className="block w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm focus:border-red-500 focus:ring-2 focus:ring-red-500/20 focus:outline-hidden dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1 text-neutral-700 dark:text-neutral-300">Meal ends</label>
                <input type="datetime-local" value={endTime} onChange={(e) => setEndTime(e.target.value)} required className="block w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm focus:border-red-500 focus:ring-2 focus:ring-red-500/20 focus:outline-hidden dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100" />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-medium text-neutral-700 dark:text-neutral-300">Committee Time Slots</label>
                <button type="button" onClick={addSlot} className="text-xs text-red-600 hover:text-red-700">+ Add slot</button>
              </div>
              {committeeSlots.map((slot, si) => (
                <div key={si} className="rounded-lg border p-3 mb-2 dark:border-neutral-700">
                  <div className="grid grid-cols-2 gap-2 mb-2">
                    <input type="time" value={slot.slotStart} onChange={(e) => updateSlot(si, "slotStart", e.target.value)} className="rounded-lg border border-neutral-300 bg-white px-2 py-1.5 text-sm focus:border-red-500 focus:ring-2 focus:ring-red-500/20 focus:outline-hidden dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100" />
                    <input type="time" value={slot.slotEnd} onChange={(e) => updateSlot(si, "slotEnd", e.target.value)} className="rounded-lg border border-neutral-300 bg-white px-2 py-1.5 text-sm focus:border-red-500 focus:ring-2 focus:ring-red-500/20 focus:outline-hidden dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100" />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {committees.map((c: any) => (
                      <label key={c._id} className={`text-xs rounded-full px-2.5 py-1 cursor-pointer border ${slot.committeeIds.includes(c._id) ? "bg-red-100 border-red-300 text-red-700 dark:bg-red-900/30 dark:border-red-700 dark:text-red-400" : "bg-neutral-50 border-neutral-200 text-neutral-600 dark:bg-neutral-800 dark:border-neutral-700 dark:text-neutral-400"}`}>
                        <input type="checkbox" checked={slot.committeeIds.includes(c._id)} onChange={() => toggleCommitteeInSlot(si, c._id)} className="hidden" />
                        {c.name}
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <Button type="submit">Create Meal</Button>
          </form>
        )}

        <div className="space-y-3">
          {meals.length === 0 ? (
            <div className="rounded-xl border-2 border-dashed p-8 text-center">
              <p className="text-sm text-neutral-500">No meals scheduled yet.</p>
            </div>
          ) : (
            meals.map((meal: any) => (
              <div key={meal._id} className="rounded-xl border bg-white p-4 dark:bg-neutral-900 dark:border-neutral-700">
                <h3 className="font-medium text-neutral-900 dark:text-white">{meal.title}</h3>
                <p className="text-xs text-neutral-500">
                  {new Date(meal.startTime).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })} – {new Date(meal.endTime).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
                </p>
                {meal.committeeSlots?.map((slot: any, i: number) => (
                  <div key={i} className="mt-2 flex items-center gap-2 text-xs text-neutral-500">
                    <span>{new Date(slot.slotStart).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })} – {new Date(slot.slotEnd).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}</span>
                    <span>·</span>
                    <span>{slot.committees?.map((c: any) => c?.name || "Unknown").join(", ")}</span>
                  </div>
                ))}
              </div>
            ))
          )}
        </div>
      </main>
    </div>
  )
}
