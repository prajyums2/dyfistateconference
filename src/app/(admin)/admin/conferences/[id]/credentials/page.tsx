"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"

interface FormField {
  label: string
  key: string
  type: string
}

interface SummaryData {
  total: number
  fieldTallies: Record<string, Record<string, number>>
  oldest: { name: string; dob: string; age: number } | null
  pendingCases: { total: number; details: { name: string; details: string }[] }
  submissions: { delegate: any; data: any }[]
}

export default function CredentialsDashboard({ params }: { params: Promise<{ id: string }> }) {
  const [id, setId] = useState("")
  const [conference, setConference] = useState<any>(null)
  const [formFields, setFormFields] = useState<FormField[]>([])
  const [summary, setSummary] = useState<SummaryData | null>(null)
  const [showAll, setShowAll] = useState(false)

  useEffect(() => {
    params.then((p) => setId(p.id))
  }, [params])

  useEffect(() => {
    if (!id) return
    fetch(`/api/conferences/${id}`).then((r) => r.json()).then(setConference)
    fetch(`/api/conferences/${id}/credentials/summary`)
      .then((r) => r.json())
      .then((data) => {
        setSummary(data)
      })
    fetch(`/api/conferences/${id}/credentials`)
      .then((r) => r.json())
      .then((data) => setFormFields(data.formFields || []))
  }, [id])

  if (!summary || typeof summary.total !== "number") {
    return (
      <div className="flex-1 flex items-center justify-center">
        <p className="text-sm text-neutral-500">{summary ? "No credentials data available" : "Loading..."}</p>
      </div>
    )
  }

  return (
    <div className="flex-1 flex flex-col">
      <header className="border-b bg-white dark:bg-neutral-950">
        <div className="flex h-14 items-center gap-3 px-6">
          <Link href="/admin" className="text-sm text-neutral-500">Conferences</Link>
          <span className="text-neutral-300">/</span>
          <Link href={`/admin/conferences/${id}`} className="text-sm text-neutral-500">{conference?.title || "..."}</Link>
          <span className="text-neutral-300">/</span>
          <span className="text-sm font-medium text-neutral-900 dark:text-white">Credentials Report</span>
        </div>
      </header>

      <main className="flex-1 p-6 space-y-6 max-w-4xl">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-lg font-semibold text-neutral-900 dark:text-white">Credentials Committee Report</h1>
            <p className="text-sm text-neutral-500">{summary.total} delegates submitted credentials</p>
          </div>
          <a href={`/api/conferences/${id}/credentials/export`} target="_blank">
            <Button type="button" size="sm">Export Presentation</Button>
          </a>
        </div>

        {/* Key Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-xl border bg-white p-4 dark:bg-neutral-900 dark:border-neutral-700">
            <p className="text-xs text-neutral-500 uppercase tracking-wide">Total Submissions</p>
            <p className="text-2xl font-bold text-neutral-900 dark:text-white mt-1">{summary.total}</p>
          </div>
          {summary.oldest?.name && (
            <div className="rounded-xl border bg-white p-4 dark:bg-neutral-900 dark:border-neutral-700">
              <p className="text-xs text-neutral-500 uppercase tracking-wide">Oldest Delegate</p>
              <p className="text-lg font-bold text-neutral-900 dark:text-white mt-1">{summary.oldest.name}</p>
              <p className="text-xs text-neutral-500">Age: {summary.oldest.age}</p>
            </div>
          )}
          <div className="rounded-xl border bg-white p-4 dark:bg-neutral-900 dark:border-neutral-700">
            <p className="text-xs text-neutral-500 uppercase tracking-wide">Pending Cases</p>
            <p className="text-2xl font-bold text-amber-600 mt-1">{summary.pendingCases?.total ?? 0}</p>
          </div>
        </div>

        {/* Tallies */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Object.entries(summary.fieldTallies || {}).map(([key, tally]) => {
            const field = formFields.find((f) => f.key === key)
            if (!field || Object.keys(tally).length === 0) return null
            const sorted = Object.entries(tally).sort((a, b) => b[1] - a[1])
            const majority = sorted[0]

            return (
              <div key={key} className="rounded-xl border bg-white p-4 dark:bg-neutral-900 dark:border-neutral-700">
                <p className="text-xs text-neutral-500 uppercase tracking-wide mb-2">{field?.label || key}</p>
                {majority && (
                  <p className="text-sm text-neutral-700 dark:text-neutral-300 mb-3">
                    Most common: <span className="font-semibold">{majority[0]}</span> ({majority[1]})
                  </p>
                )}
                <div className="space-y-1.5">
                  {sorted.slice(0, 5).map(([value, count]) => (
                    <div key={value} className="flex items-center gap-2">
                      <span className="text-sm text-neutral-600 w-32 truncate">{value}</span>
                      <div className="flex-1 h-5 rounded-full bg-neutral-100 dark:bg-neutral-700 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-red-500"
                          style={{ width: `${(count / summary.total) * 100}%` }}
                        />
                      </div>
                      <span className="text-xs text-neutral-500 w-8 text-right">{count}</span>
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>

        {/* Pending Case Details */}
        {(summary.pendingCases?.details?.length ?? 0) > 0 && (
          <div className="rounded-xl border bg-white p-4 dark:bg-neutral-900 dark:border-neutral-700">
            <h2 className="text-sm font-semibold text-neutral-900 mb-3 dark:text-white">Pending Case Details</h2>
            <div className="space-y-2">
              {summary.pendingCases.details.map((item, i) => (
                <div key={i} className="rounded-lg bg-amber-50 border border-amber-200 p-3 dark:bg-amber-900/20 dark:border-amber-800">
                  <p className="text-sm font-medium text-amber-800 dark:text-amber-300">{item.name}</p>
                  <p className="text-sm text-amber-700 dark:text-amber-400 mt-0.5">{item.details}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* All Submissions Table */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-neutral-700 dark:text-neutral-300">All Submissions</h2>
            <button onClick={() => setShowAll(!showAll)} className="text-xs text-blue-600 underline">
              {showAll ? "Collapse" : `Show all (${summary.submissions.length})`}
            </button>
          </div>
          {showAll && (
            <div className="rounded-xl border bg-white dark:bg-neutral-900 dark:border-neutral-700 overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-neutral-50 dark:bg-neutral-800">
                    <th className="text-left px-4 py-3 font-medium text-neutral-600 dark:text-neutral-400">Name</th>
                    <th className="text-left px-4 py-3 font-medium text-neutral-600 dark:text-neutral-400">Email</th>
                    {formFields.slice(0, 4).map((f) => (
                      <th key={f.key} className="text-left px-4 py-3 font-medium text-neutral-600 dark:text-neutral-400">{f.label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {summary.submissions.map((sub, i) => (
                    <tr key={i} className="border-b dark:border-neutral-800">
                      <td className="px-4 py-3 text-neutral-900 dark:text-white">{sub.delegate?.name || "—"}</td>
                      <td className="px-4 py-3 text-neutral-500">{sub.delegate?.email || "—"}</td>
                      {formFields.slice(0, 4).map((f) => (
                        <td key={f.key} className="px-4 py-3 text-neutral-500">{sub.data?.[f.key] || "—"}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
