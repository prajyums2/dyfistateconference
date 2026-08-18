"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"

interface Committee {
  _id: string
  name: string
  level: string
}

interface CommitteeConfig {
  level: string
  committeeIds: string[]
  maxDelegates: number
}

interface PageProps {
  params: Promise<{ id: string }>
}

export default function ConferenceCommitteesPage({ params }: PageProps) {
  const router = useRouter()
  const [id, setId] = useState("")
  const [conference, setConference] = useState<any>(null)
  const [availableCommittees, setAvailableCommittees] = useState<Committee[]>([])
  const [configs, setConfigs] = useState<CommitteeConfig[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")

  useEffect(() => {
    params.then((p) => setId(p.id))
  }, [params])

  useEffect(() => {
    if (!id) return
    fetch(`/api/conferences/${id}`)
      .then((r) => r.json())
      .then(setConference)
    fetch(`/api/conferences/${id}/committees`)
      .then((r) => r.json())
      .then((data) => {
        setAvailableCommittees(data.available || [])
        setConfigs(data.configs || [])
      })
  }, [id])

  function addConfig() {
    setConfigs([...configs, { level: "", committeeIds: [], maxDelegates: 5 }])
  }

  function removeConfig(index: number) {
    setConfigs(configs.filter((_, i) => i !== index))
  }

  function updateConfig(index: number, field: keyof CommitteeConfig, value: any) {
    const updated = [...configs]
    updated[index] = { ...updated[index], [field]: value }
    setConfigs(updated)
  }

  function toggleCommittee(configIndex: number, committeeId: string) {
    const config = configs[configIndex]
    const ids = config.committeeIds.includes(committeeId)
      ? config.committeeIds.filter((id) => id !== committeeId)
      : [...config.committeeIds, committeeId]
    updateConfig(configIndex, "committeeIds", ids)
  }

  async function handleSave() {
    setError("")
    setSuccess("")
    setLoading(true)

    const res = await fetch(`/api/conferences/${id}/committees`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ committeeConfigs: configs }),
    })

    setLoading(false)
    if (!res.ok) {
      const data = await res.json()
      setError(data.error || "Failed to save")
      return
    }

    setSuccess("Committee configuration saved.")
    router.refresh()
  }

  const grouped = availableCommittees.reduce<Record<string, Committee[]>>((acc, c) => {
    if (!acc[c.level]) acc[c.level] = []
    acc[c.level].push(c)
    return acc
  }, {})

  return (
    <div className="flex-1 flex flex-col">
      <header className="border-b bg-white dark:bg-neutral-950">
        <div className="flex h-14 items-center gap-3 px-6">
          <Link href="/admin" className="text-sm text-neutral-500">Conferences</Link>
          <span className="text-neutral-300">/</span>
          <Link href={`/admin/conferences/${id}`} className="text-sm text-neutral-500">{conference?.title || "..."}</Link>
          <span className="text-neutral-300">/</span>
          <span className="text-sm font-medium text-neutral-900 dark:text-white">Committees</span>
        </div>
      </header>

      <main className="flex-1 p-6 max-w-3xl">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-lg font-semibold text-neutral-900 dark:text-white">Committee Configuration</h1>
            <p className="text-sm text-neutral-500">Configure which committees can participate and their delegate quota</p>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={addConfig}>
            Add Level
          </Button>
        </div>

        {error && (
          <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700 mb-4 dark:bg-red-900/20 dark:border-red-800 dark:text-red-400">{error}</div>
        )}
        {success && (
          <div className="rounded-lg bg-green-50 border border-green-200 p-3 text-sm text-green-700 mb-4 dark:bg-green-900/20 dark:border-green-800 dark:text-green-400">{success}</div>
        )}

        {configs.length === 0 ? (
          <div className="rounded-xl border-2 border-dashed p-8 text-center">
            <p className="text-sm text-neutral-500">No committee levels configured yet.</p>
            <p className="text-xs text-neutral-400 mt-1">Click &quot;Add Level&quot; to add committees that can participate.</p>
          </div>
        ) : (
          <div className="space-y-6">
            {configs.map((config, index) => (
              <div key={index} className="rounded-xl border bg-white p-5 dark:bg-neutral-900 dark:border-neutral-700">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <select
                      value={config.level}
                      onChange={(e) => updateConfig(index, "level", e.target.value)}
                      className="rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-sm focus:border-red-500 focus:ring-2 focus:ring-red-500/20 focus:outline-hidden dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
                    >
                      <option value="">Select level</option>
                      {Object.keys(grouped).map((l) => (
                        <option key={l} value={l} className="capitalize">{l}</option>
                      ))}
                    </select>
                    <div className="flex items-center gap-2 text-sm text-neutral-500">
                      <span>Max per committee:</span>
                      <input
                        type="number"
                        min={1}
                        value={config.maxDelegates}
                        onChange={(e) => updateConfig(index, "maxDelegates", parseInt(e.target.value) || 1)}
                        className="w-16 rounded-lg border border-neutral-300 bg-white px-2 py-1 text-sm text-center focus:border-red-500 focus:ring-2 focus:ring-red-500/20 focus:outline-hidden dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeConfig(index)}
                    className="text-xs text-red-600 hover:text-red-700"
                  >
                    Remove
                  </button>
                </div>

                {config.level && grouped[config.level] ? (
                  <div className="space-y-1.5">
                    {grouped[config.level].map((committee) => (
                      <label
                        key={committee._id}
                        className="flex items-center gap-3 rounded-lg px-3 py-2 hover:bg-neutral-50 cursor-pointer dark:hover:bg-neutral-800"
                      >
                        <input
                          type="checkbox"
                          checked={config.committeeIds.includes(committee._id)}
                          onChange={() => toggleCommittee(index, committee._id)}
                          className="rounded border-neutral-300 text-red-600 focus:ring-red-500"
                        />
                        <span className="text-sm text-neutral-700 dark:text-neutral-300">{committee.name}</span>
                      </label>
                    ))}
                    {config.committeeIds.length === 0 && (
                      <p className="text-xs text-neutral-400 italic">No committees selected. All {config.level} committees will be allowed.</p>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-neutral-400 italic">Select a level to show available committees.</p>
                )}
              </div>
            ))}
          </div>
        )}

        {configs.length > 0 && (
          <div className="mt-6">
            <Button onClick={handleSave} disabled={loading}>
              {loading ? "Saving..." : "Save Configuration"}
            </Button>
          </div>
        )}
      </main>
    </div>
  )
}
