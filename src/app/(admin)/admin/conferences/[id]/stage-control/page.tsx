"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { useSSE } from "@/lib/use-sse"

const STAGE_LINKS: Record<string, string> = {
  registration: "delegations",
  committee_formation: "conference-committees",
  credential_report: "credentials",
  public_discussion: "public-discussion",
}

const BLOCK_TYPES: Record<string, { label: string; color: string }> = {
  introduction: { label: "Introduction", color: "bg-blue-100 text-blue-700" },
  report_to_delegates: { label: "Report to Delegates", color: "bg-purple-100 text-purple-700" },
  committee_report: { label: "Committee Report", color: "bg-amber-100 text-amber-700" },
  discussion: { label: "Discussion", color: "bg-green-100 text-green-700" },
  prameyam_slot: { label: "Prameyam (Motion)", color: "bg-red-100 text-red-700" },
  committee_proposal: { label: "Committee Proposal", color: "bg-indigo-100 text-indigo-700" },
  break: { label: "Break", color: "bg-neutral-100 text-neutral-600" },
  closing: { label: "Closing", color: "bg-rose-100 text-rose-700" },
  custom: { label: "Custom", color: "bg-neutral-100 text-neutral-600" },
}

function formatTime(d: string) {
  return new Date(d).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })
}

export default function StageControlPage({ params }: { params: Promise<{ id: string }> }) {
  const [id, setId] = useState("")
  const [conference, setConference] = useState<any>(null)
  const [stageData, setStageData] = useState<any>(null)
  const [agenda, setAgenda] = useState<any[]>([])
  const [saving, setSaving] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [confirmStartId, setConfirmStartId] = useState<string | null>(null)
  const [confirmMsg, setConfirmMsg] = useState("")

  useSSE(id, {
    stage_change: (data) => {
      setStageData((prev: any) => prev ? { ...prev, currentStage: data.currentStage } : prev)
    },
  })

  useEffect(() => { params.then((p) => setId(p.id)) }, [params])
  useEffect(() => {
    if (!id) return
    fetch(`/api/conferences/${id}`).then((r) => r.json()).then(setConference)
    fetch(`/api/conferences/${id}/stage`).then((r) => r.json()).then(setStageData)
    loadAgenda()
  }, [id])

  function loadAgenda() {
    fetch(`/api/agenda?conferenceId=${id}`).then((r) => r.json()).then(setAgenda).catch(() => {})
  }

  async function goToStage(stage: string) {
    setSaving(true)
    await fetch(`/api/conferences/${id}/stage`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stage }),
    })
    setSaving(false)
    const res = await fetch(`/api/conferences/${id}/stage`)
    setStageData(await res.json())
  }

  async function startItem(itemId: string) {
    setBusyId(itemId)
    await fetch(`/api/agenda/${itemId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ actualStartTime: new Date().toISOString() }),
    })
    setBusyId(null)
    setConfirmStartId(null)
    setConfirmMsg("")
    loadAgenda()
  }

  async function endItem(itemId: string) {
    setBusyId(itemId)
    await fetch(`/api/agenda/${itemId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ actualEndTime: new Date().toISOString() }),
    })
    setBusyId(null)
    loadAgenda()
  }

  async function backOneItem(itemId: string) {
    setBusyId(itemId)
    await fetch(`/api/agenda/${itemId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ actualStartTime: null, actualEndTime: null }),
    })
    setBusyId(null)
    setConfirmStartId(null)
    setConfirmMsg("")
    loadAgenda()
  }

  function askStart(item: any) {
    if (confirmStartId === item._id) {
      startItem(item._id)
      return
    }
    setConfirmStartId(item._id)
    setConfirmMsg("Confirm to start this agenda item — it becomes Live for all delegates.")
  }

  const days = [...new Set(agenda.map((i: any) => i.day))].sort((a: any, b: any) => a - b)
  const liveItem = agenda.find((i: any) => i.actualStartTime && !i.actualEndTime)

  return (
    <div className="flex-1 flex flex-col">
      <header className="border-b bg-white dark:bg-neutral-950">
        <div className="flex h-14 items-center gap-3 px-6">
          <Link href="/admin" className="text-sm text-neutral-500">Conferences</Link>
          <span className="text-neutral-300">/</span>
          <Link href={`/admin/conferences/${id}`} className="text-sm text-neutral-500">{conference?.title || "..."}</Link>
          <span className="text-neutral-300">/</span>
          <span className="text-sm font-medium text-neutral-900 dark:text-white">Agenda Control</span>
        </div>
      </header>

      <main className="flex-1 p-6 grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div>
          <h1 className="text-lg font-semibold text-neutral-900 mb-1 dark:text-white">Agenda Stage Control</h1>
          <p className="text-sm text-neutral-500 mb-6">Move the conference through each stage of the agenda</p>

          <div className="space-y-2">
            {stageData?.stages?.map((stage: any, i: number) => {
              const isCurrent = stage.id === stageData.currentStage
              const isPast = stageData.currentIndex > i
              const link = STAGE_LINKS[stage.id]

              return (
                <div key={stage.id}
                  className={`rounded-xl border p-4 transition-all ${
                    isCurrent ? "bg-red-50 border-red-300 dark:bg-red-900/20 dark:border-red-700" :
                    isPast ? "bg-green-50 border-green-200 dark:bg-green-900/20 dark:border-green-800" :
                    "bg-white dark:bg-neutral-900 dark:border-neutral-700"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                        isCurrent ? "bg-red-600 text-white" :
                        isPast ? "bg-green-500 text-white" :
                        "bg-neutral-200 text-neutral-500 dark:bg-neutral-700"
                      }`}>
                        {isPast ? "✓" : i + 1}
                      </span>
                      <div>
                        <span className={`text-sm font-medium ${
                          isCurrent ? "text-red-800 dark:text-red-300" :
                          isPast ? "text-green-800 dark:text-green-300" :
                          "text-neutral-500 dark:text-neutral-400"
                        }`}>
                          {stage.label}
                        </span>
                        <p className="text-xs text-neutral-400">{stage.description}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {link && (
                        <Link href={`/admin/conferences/${id}/${link}`}
                          className="text-xs text-blue-600 underline hover:text-blue-700">
                          Open
                        </Link>
                      )}
                      {isCurrent && !isPast && (
                        <span className="text-xs font-medium text-red-600 bg-red-100 px-2 py-0.5 rounded-full">Active</span>
                      )}
                    </div>
                  </div>

                  {isCurrent && (
                    <div className="mt-3 flex gap-2">
                      {i > 0 && (
                        <Button type="button" size="sm" variant="outline" onClick={() => goToStage(stageData.stages[i - 1].id)} disabled={saving}>
                          ← Previous
                        </Button>
                      )}
                      {i < stageData.stages.length - 1 && (
                        <Button type="button" size="sm" onClick={() => goToStage(stageData.stages[i + 1].id)} disabled={saving}>
                          Next: {stageData.stages[i + 1].label} →
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>

        <div>
          <h1 className="text-lg font-semibold text-neutral-900 mb-1 dark:text-white">Agenda Blocks</h1>
          <p className="text-sm text-neutral-500 mb-6">Drive the live agenda — start and end planned items as they happen</p>

          {confirmMsg && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 dark:bg-amber-900/20 dark:border-amber-700 p-4 mb-4">
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm text-amber-800 dark:text-amber-300">{confirmMsg}</p>
                <button onClick={() => { setConfirmStartId(null); setConfirmMsg("") }}
                  className="text-xs text-amber-600 hover:text-amber-700 flex-shrink-0">Cancel</button>
              </div>
            </div>
          )}

          {liveItem && (
            <div className="rounded-xl border border-red-300 bg-red-50 dark:bg-red-900/20 dark:border-red-700 p-4 mb-4">
              <div className="flex items-center gap-2">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-600" />
                </span>
                <p className="text-[10px] font-semibold uppercase tracking-widest text-red-600">Live Now</p>
              </div>
              <p className="text-sm font-semibold text-neutral-900 dark:text-white mt-1.5">{liveItem.title}</p>
              <p className="text-xs text-neutral-500 mt-0.5">
                Started {new Date(liveItem.actualStartTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                {liveItem.location ? ` · ${liveItem.location}` : ""}
              </p>
              <div className="mt-3 flex gap-2">
                <Button type="button" size="sm" variant="outline" onClick={() => backOneItem(liveItem._id)} disabled={busyId === liveItem._id}>
                  ← Back one item
                </Button>
                <Button type="button" size="sm" onClick={() => endItem(liveItem._id)} disabled={busyId === liveItem._id}>
                  End item
                </Button>
              </div>
            </div>
          )}

          {days.length === 0 ? (
            <div className="rounded-xl border-2 border-dashed p-12 text-center">
              <p className="text-sm text-neutral-500">No agenda items yet.</p>
              <p className="text-xs text-neutral-400 mt-1">Add blocks in the Agenda Planner first.</p>
            </div>
          ) : (
            <div className="space-y-6">
              {days.map((dayNum) => {
                const dayItems = agenda.filter((i: any) => i.day === dayNum)
                  .sort((a: any, b: any) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())
                return (
                  <div key={dayNum}>
                    <h2 className="text-sm font-medium text-neutral-500 uppercase tracking-wider mb-3">Day {dayNum}</h2>
                    <div className="space-y-1.5">
                      {dayItems.map((item: any) => {
                        const meta = BLOCK_TYPES[item.type] || BLOCK_TYPES.custom
                        const isLive = !!item.actualStartTime && !item.actualEndTime
                        const isDone = !!item.actualEndTime
                        return (
                          <div key={item._id}
                            className={`rounded-xl border bg-white p-3.5 transition-all dark:bg-neutral-900 dark:border-neutral-700 ${isDone ? "opacity-60" : ""} ${isLive ? "border-red-300 ring-1 ring-red-200" : ""}`}>
                            <div className="flex items-start gap-3">
                              <div className="text-right min-w-[70px] flex-shrink-0">
                                <div className="text-xs font-medium text-neutral-700 dark:text-neutral-300">{formatTime(item.startTime)}</div>
                                <div className="text-[10px] text-neutral-400">—</div>
                                <div className="text-xs font-medium text-neutral-700 dark:text-neutral-300">{formatTime(item.endTime)}</div>
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className={`text-[10px] rounded-full px-1.5 py-0.5 font-medium ${meta.color}`}>{meta.label}</span>
                                  {isLive && <span className="text-[10px] text-red-600 font-medium">● Live</span>}
                                  {isDone && <span className="text-[10px] text-green-600">✓ Done</span>}
                                </div>
                                <h3 className="text-sm font-medium text-neutral-900 mt-0.5 dark:text-white">{item.title}</h3>
                                <div className="flex items-center gap-3 text-[10px] text-neutral-400 mt-1">
                                  {item.speaker && <span>🎤 {item.speaker}</span>}
                                  {item.location && <span>📍 {item.location}</span>}
                                </div>
                              </div>
                              <div className="flex items-start gap-1 flex-shrink-0">
                                {!isLive && !isDone && (
                                  confirmStartId === item._id ? (
                                    <button onClick={() => askStart(item)} disabled={busyId === item._id}
                                      className="text-[10px] font-semibold text-amber-700 bg-amber-100 hover:bg-amber-200 px-2 py-0.5 rounded disabled:opacity-50">Confirm start?</button>
                                  ) : (
                                    <button onClick={() => askStart(item)}
                                      className="text-[10px] text-green-600 hover:text-green-700 px-1.5 py-0.5 rounded hover:bg-green-50">Start</button>
                                  )
                                )}
                                {isLive && (
                                  <>
                                    <button onClick={() => endItem(item._id)} disabled={busyId === item._id}
                                      className="text-[10px] text-blue-600 hover:text-blue-700 px-1.5 py-0.5 rounded hover:bg-blue-50 disabled:opacity-50">End</button>
                                    <button onClick={() => backOneItem(item._id)} disabled={busyId === item._id}
                                      className="text-[10px] text-neutral-500 hover:text-neutral-700 px-1.5 py-0.5 rounded hover:bg-neutral-50 disabled:opacity-50">Back</button>
                                  </>
                                )}
                                {isDone && (
                                  <>
                                    <button onClick={() => startItem(item._id)} disabled={busyId === item._id}
                                      className="text-[10px] text-neutral-400 hover:text-neutral-600 px-1.5 py-0.5 rounded hover:bg-neutral-50 disabled:opacity-50">Restart</button>
                                    <button onClick={() => backOneItem(item._id)} disabled={busyId === item._id}
                                      className="text-[10px] text-neutral-400 hover:text-neutral-600 px-1.5 py-0.5 rounded hover:bg-neutral-50 disabled:opacity-50">Back</button>
                                  </>
                                )}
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
        </div>
      </main>
    </div>
  )
}
