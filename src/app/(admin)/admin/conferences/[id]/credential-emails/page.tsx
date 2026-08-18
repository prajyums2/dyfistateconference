"use client"

import { useState, useEffect } from "react"
import { useParams } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"

interface OutboxEntry {
  _id: string
  email: string
  name: string
  committeeName: string
  password: string
  status: string
  generatedAt: string
  sentAt?: string
}

export default function CredentialEmailsPage() {
  const { id } = useParams()
  const [conference, setConference] = useState<any>(null)
  const [entries, setEntries] = useState<OutboxEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState("")
  const [message, setMessage] = useState("")

  function load() {
    if (!id) return
    setLoading(true)
    fetch(`/api/conferences/${id}/credential-emails`)
      .then((r) => r.json())
      .then((d) => {
        setConference(d.conference)
        setEntries(d.entries || [])
      })
      .catch(() => setError("Failed to load"))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [id])

  async function generate() {
    setGenerating(true)
    setError("")
    setMessage("")
    const res = await fetch(`/api/conferences/${id}/credential-emails`, { method: "POST" })
    setGenerating(false)
    if (!res.ok) {
      const d = await res.json()
      setError(d.error || "Failed to generate")
      return
    }
    const d = await res.json()
    setMessage(`Generated login credentials for ${d.generated} delegates.`)
    load()
  }

  async function sendEmails() {
    setSending(true)
    setError("")
    setMessage("")
    const res = await fetch(`/api/conferences/${id}/credential-emails/send`, { method: "POST" })
    setSending(false)
    if (!res.ok) {
      const d = await res.json()
      setError(d.error || "Failed to send emails")
      return
    }
    const d = await res.json()
    setMessage(`Emails sent to ${d.sent} delegates${d.failed?.length ? `, ${d.failed.length} failed` : ""}.`)
    load()
  }

  async function markSent(entryId: string) {
    await fetch(`/api/conferences/${id}/credential-emails`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entryId }),
    })
    load()
  }

  async function clearAll() {
    await fetch(`/api/conferences/${id}/credential-emails`, { method: "DELETE" })
    load()
  }

  return (
    <div className="flex-1 flex flex-col">
      <header className="border-b bg-white dark:bg-neutral-950">
        <div className="flex h-14 items-center gap-3 px-6">
          <Link href={`/admin/conferences/${id}`} className="text-sm text-neutral-500">Conference</Link>
          <span className="text-neutral-300 dark:text-neutral-600">/</span>
          <span className="text-sm font-medium text-neutral-900 dark:text-white">Credential Emails</span>
        </div>
      </header>

      <main className="flex-1 p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-xl font-bold text-neutral-900 dark:text-white">Delegate Login Credentials</h1>
            <p className="mt-1 text-sm text-neutral-500">
              Generate an email + password for every registered delegate, then send each delegate their
              credentials directly via email.
            </p>
          </div>
          <div className="flex gap-2">
            <Button onClick={generate} disabled={generating} variant="outline">
              {generating ? "Generating..." : "Generate Credentials"}
            </Button>
            {entries.some((e) => e.status === "queued") && (
              <Button onClick={sendEmails} disabled={sending}>
                {sending ? "Sending..." : "Send Emails"}
              </Button>
            )}
            {entries.length > 0 && (
              <Button onClick={clearAll} variant="ghost" className="text-red-600">
                Clear all
              </Button>
            )}
          </div>
        </div>

        {message && (
          <div className="mb-4 rounded-lg bg-green-50 border border-green-200 p-3 text-sm text-green-700">
            {message}
          </div>
        )}
        {error && (
          <div className="mb-4 rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="rounded-xl border bg-white p-4 dark:bg-neutral-900">
            <p className="text-xs text-neutral-500">Delegates</p>
            <p className="text-2xl font-bold mt-1 text-neutral-900 dark:text-white">{entries.length}</p>
          </div>
          <div className="rounded-xl border bg-white p-4 dark:bg-neutral-900">
            <p className="text-xs text-neutral-500">Queued</p>
            <p className="text-2xl font-bold mt-1 text-amber-600">{entries.filter((e) => e.status === "queued").length}</p>
          </div>
          <div className="rounded-xl border bg-white p-4 dark:bg-neutral-900">
            <p className="text-xs text-neutral-500">Marked Sent</p>
            <p className="text-2xl font-bold mt-1 text-green-600">{entries.filter((e) => e.status === "sent").length}</p>
          </div>
        </div>

        {loading ? (
          <p className="text-sm text-neutral-500">Loading...</p>
        ) : entries.length === 0 ? (
          <div className="rounded-xl border border-dashed p-10 text-center">
            <p className="text-sm text-neutral-500">
              No credentials generated yet. Click "Generate Credentials" to create login credentials for all
              registered delegates.
            </p>
          </div>
        ) : (
          <div className="rounded-xl border bg-white overflow-hidden dark:bg-neutral-900">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-xs text-neutral-500">
                  <th className="px-4 py-3 font-medium">Name</th>
                  <th className="px-4 py-3 font-medium">Email</th>
                  <th className="px-4 py-3 font-medium">Committee</th>
                  <th className="px-4 py-3 font-medium">Password</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {entries.map((e) => (
                  <tr key={e._id} className="border-b last:border-0">
                    <td className="px-4 py-3 text-neutral-900 dark:text-white">{e.name}</td>
                    <td className="px-4 py-3 text-neutral-600 dark:text-neutral-400">{e.email}</td>
                    <td className="px-4 py-3 text-neutral-500">{e.committeeName}</td>
                    <td className="px-4 py-3">
                      <code className="rounded bg-neutral-100 px-1.5 py-0.5 text-xs dark:bg-neutral-800">{e.password}</code>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs rounded-full px-2 py-0.5 ${
                        e.status === "sent" ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"
                      }`}>
                        {e.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {e.status === "queued" && (
                        <button onClick={() => markSent(e._id)} className="text-xs text-blue-600 hover:underline">
                          Mark sent
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="mt-6 rounded-lg bg-neutral-50 border p-4 text-xs text-neutral-500">
          <p className="font-medium text-neutral-700 mb-1">How delivery works</p>
          <p>
            "Generate Credentials" creates (or refreshes) an email + password for every registered
            delegate. "Send Emails" sends each queued credential via Gmail SMTP — delegates get their
            login credentials directly in their inbox. Failed sends stay queued for retry.
          </p>
        </div>
      </main>
    </div>
  )
}
