"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"

export default function ConferenceCommitteesPage({ params }: { params: Promise<{ id: string }> }) {
  const [id, setId] = useState("")
  const [conference, setConference] = useState<any>(null)
  const [data, setData] = useState<{ committees: any[]; types: any[] }>({ committees: [], types: [] })
  const [users, setUsers] = useState<any[]>([])
  const [expandedType, setExpandedType] = useState<string | null>(null)
  const [memberSearch, setMemberSearch] = useState("")
  const [selectedMembers, setSelectedMembers] = useState<string[]>([])
  const [saving, setSaving] = useState(false)
  const [loginLoading, setLoginLoading] = useState<string | null>(null)
  const [loginResult, setLoginResult] = useState<{ 
  type: string; 
  label: string; 
  email: string; 
  password: string 
} | null>(null)

  useEffect(() => { params.then((p) => setId(p.id)) }, [params])

  function load() {
    if (!id) return
    fetch(`/api/conferences/${id}`).then((r) => r.json()).then(setConference)
    fetch(`/api/conferences/${id}/conference-committees`).then((r) => r.json()).then(setData)
    fetch(`/api/registration?conferenceId=${id}`).then((r) => r.json()).then((regs) => {
      setUsers(regs.map((r: any) => r.delegate).filter(Boolean))
    })
  }

  useEffect(() => { load() }, [id])

  async function generateLogin(type: string) {
    setLoginLoading(type)
    const res = await fetch(`/api/conferences/${id}/conference-committees/credentials`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type, regenerate: !!getCommittee(type)?.loginEnabled }),
    })
    setLoginLoading(null)
    if (res.ok) {
      const data = await res.json()
      setLoginResult(data)
    }
  }

  async function disableLogin(type: string) {
    await fetch(`/api/conferences/${id}/conference-committees/credentials`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type }),
    })
    load()
  }

  const getCommittee = (type: string) => data.committees.find((c: any) => c.type === type)

  async function saveCommittee(type: string) {
    setSaving(true)
    await fetch(`/api/conferences/${id}/conference-committees`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type, members: selectedMembers.map((uid) => ({ delegate: uid, role: "member" })) }),
    })
    setSaving(false)
    setExpandedType(null)
    load()
  }

  async function dissolveCommittee(type: string) {
    await fetch(`/api/conferences/${id}/conference-committees`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type }),
    })
    load()
  }

  const filteredUsers = users.filter((u: any) =>
    u.name?.toLowerCase().includes(memberSearch.toLowerCase())
  )

  return (
    <div className="flex-1 flex flex-col">
      <header className="border-b bg-white dark:bg-neutral-950">
        <div className="flex h-14 items-center gap-3 px-6">
          <Link href="/admin" className="text-sm text-neutral-500">Conferences</Link>
          <span className="text-neutral-300">/</span>
          <Link href={`/admin/conferences/${id}`} className="text-sm text-neutral-500">{conference?.title || "..."}</Link>
          <span className="text-neutral-300">/</span>
          <span className="text-sm font-medium text-neutral-900 dark:text-white">Conference Committees</span>
        </div>
      </header>

      <main className="flex-1 p-6 max-w-3xl">
        <h1 className="text-lg font-semibold text-neutral-900 mb-1 dark:text-white">Conference Committees</h1>
        <p className="text-sm text-neutral-500 mb-6">Form temporary committees to run the conference proceedings</p>

        <div className="space-y-3">
          {data.types.map((t: any) => {
            const committee = getCommittee(t.type)
            const isExpanded = expandedType === t.type
            const memberCount = committee?.members?.length || 0

            return (
              <div key={t.type} className="rounded-xl border bg-white dark:bg-neutral-900 dark:border-neutral-700">
                <button onClick={() => setExpandedType(isExpanded ? null : t.type)}
                  className="w-full flex items-center justify-between px-4 py-3 text-left">
                  <div>
                    <span className="font-medium text-sm text-neutral-900 dark:text-white">{t.label}</span>
                    <p className="text-xs text-neutral-500 mt-0.5">{t.description}</p>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className={memberCount > 0 ? "text-green-600 font-medium" : "text-neutral-400"}>{memberCount} members</span>
                    {committee?.formedAt && <span className="text-neutral-300">Formed ✓</span>}
                  </div>
                </button>

                {isExpanded && (
                  <div className="border-t px-4 py-4 dark:border-neutral-700 space-y-3">
                    <div>
                      <input type="text" value={memberSearch} onChange={(e) => setMemberSearch(e.target.value)}
                        placeholder="Search delegates..."
                        className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm focus:border-red-500 focus:outline-hidden dark:bg-neutral-800 dark:border-neutral-700 dark:text-neutral-100" />
                    </div>
                    <div className="space-y-1 max-h-48 overflow-y-auto">
                      {filteredUsers.map((u: any) => {
                        const isSelected = selectedMembers.includes(u._id) ||
                          committee?.members?.some((m: any) => m.delegate?._id === u._id || m.delegate === u._id)
                        return (
                          <label key={u._id} className="flex items-center gap-2 px-2 py-1.5 rounded hover:bg-neutral-50 cursor-pointer dark:hover:bg-neutral-800">
                            <input type="checkbox" checked={isSelected} onChange={() => {
                              if (isSelected) setSelectedMembers(selectedMembers.filter((s) => s !== u._id))
                              else setSelectedMembers([...selectedMembers, u._id])
                            }} className="rounded border-neutral-300 text-red-600 focus:ring-red-500" />
                            <span className="text-sm text-neutral-700 dark:text-neutral-300">{u.name}</span>
                            <span className="text-xs text-neutral-400">{u.email}</span>
                          </label>
                        )
                      })}
                      {filteredUsers.length === 0 && <p className="text-xs text-neutral-400 text-center py-2">No delegates found</p>}
                    </div>

                    {committee && (
                      <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-3 space-y-2 dark:border-neutral-700 dark:bg-neutral-800">
                        <p className="text-xs font-medium text-neutral-700 uppercase tracking-wide dark:text-neutral-300">Shared Committee Login</p>
                        {committee.loginEnabled ? (
                          <>
                            <p className="text-xs text-neutral-500">A shared login is enabled for this committee. Members sign in with it to open their committee dashboard.</p>
                            <div className="flex flex-wrap gap-2">
                              <Button type="button" variant="outline" size="sm" onClick={() => generateLogin(t.type)} disabled={loginLoading === t.type}>
                                {loginLoading === t.type ? "Generating..." : "Regenerate Login"}
                              </Button>
                              <Button type="button" variant="ghost" size="sm" onClick={() => disableLogin(t.type)}>
                                Disable
                              </Button>
                            </div>
                          </>
                        ) : (
                          <>
                            <p className="text-xs text-neutral-500">No shared login yet. Generate one to let committee members sign in as this committee.</p>
                            <Button type="button" size="sm" onClick={() => generateLogin(t.type)} disabled={loginLoading === t.type}>
                              {loginLoading === t.type ? "Generating..." : "Generate Login"}
                            </Button>
                          </>
                        )}
                      </div>
                    )}

                    <div className="flex justify-end gap-2">
                      {committee && (
                        <Button type="button" variant="outline" size="sm" onClick={() => dissolveCommittee(t.type)}>
                          Dissolve
                        </Button>
                      )}
                      <Button type="button" size="sm" onClick={() => saveCommittee(t.type)} disabled={saving}>
                        {saving ? "Saving..." : committee ? "Update Committee" : "Form Committee"}
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>

        {loginResult && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-md rounded-xl border border-neutral-200 bg-white p-6 shadow-xl dark:border-neutral-700 dark:bg-neutral-900">
              <h3 className="text-sm font-semibold text-neutral-900 mb-1 dark:text-white">{loginResult.label} Shared Login</h3>
              <p className="text-xs text-neutral-500 mb-4">Share these credentials with the committee members. They sign in at /login to reach their committee dashboard.</p>
              <div className="space-y-3 text-sm">
                <div>
                  <p className="text-xs font-medium text-neutral-500 mb-1">Email</p>
                  <p className="rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 font-mono text-neutral-900 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-100">{loginResult.email}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-neutral-500 mb-1">Password</p>
                  <p className="rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 font-mono text-neutral-900 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-100">{loginResult.password}</p>
                </div>
              </div>
              <div className="mt-5 flex justify-end gap-2">
                <Button type="button" variant="outline" size="sm" onClick={() => navigator.clipboard?.writeText(`${loginResult.email} / ${loginResult.password}`)}>
                  Copy
                </Button>
                <Button type="button" size="sm" onClick={() => { setLoginResult(null); load() }}>Done</Button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
