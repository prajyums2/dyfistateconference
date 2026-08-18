"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"

interface Committee {
  _id: string
  name: string
  level: string
}

interface RegistrationItem {
  _id: string
  delegate?: { _id?: string; name: string; email: string; phone: string; organization: string; designation?: string }
  committee?: { _id?: string; name: string; level: string }
  status: string
  createdAt: string
}

interface PageProps {
  params: Promise<{ id: string }>
}

const STATUS_OPTIONS = ["pending", "approved", "checked_in"]

export default function DelegatesPage({ params }: PageProps) {
  const [id, setId] = useState("")
  const [conference, setConference] = useState<any>(null)
  const [registrations, setRegistrations] = useState<RegistrationItem[]>([])
  const [committees, setCommittees] = useState<Committee[]>([])

  const [showForm, setShowForm] = useState(false)
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [phone, setPhone] = useState("")
  const [organization, setOrganization] = useState("")
  const [committeeId, setCommitteeId] = useState("")
  const [isCustom, setIsCustom] = useState(false)
  const [customName, setCustomNameState] = useState("")
  const [customLevel, setCustomLevel] = useState("")

  const [editing, setEditing] = useState<string | null>(null)
  const [editForm, setEditForm] = useState({
    name: "",
    email: "",
    phone: "",
    organization: "",
    designation: "",
    committeeId: "",
    status: "approved",
  })
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null)

  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")

  useEffect(() => {
    params.then((p) => setId(p.id))
  }, [params])

  function loadData() {
    if (!id) return
    fetch(`/api/conferences/${id}`).then((r) => r.json()).then(setConference)
    fetch(`/api/registration?conferenceId=${id}`).then((r) => r.json()).then(setRegistrations)
    fetch(`/api/conferences/${id}/committees`).then((r) => r.json()).then((data) => {
      const allIds = (data.configs || []).flatMap((c: any) => c.committeeIds)
      const available = (data.available || []).filter((c: Committee) =>
        allIds.length === 0 || allIds.includes(c._id)
      )
      setCommittees(available)
    })
  }

  useEffect(() => { loadData() }, [id])

  function startEdit(reg: RegistrationItem) {
    setEditing(reg._id)
    setConfirmDelete(null)
    setError("")
    setEditForm({
      name: reg.delegate?.name || "",
      email: reg.delegate?.email || "",
      phone: reg.delegate?.phone || "",
      organization: reg.delegate?.organization || "",
      designation: reg.delegate?.designation || "",
      committeeId: reg.committee?._id || "",
      status: reg.status,
    })
  }

  function cancelEdit() {
    setEditing(null)
    setError("")
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError("")
    setSuccess("")
    if (!name.trim() || !email.trim()) {
      setError("Name and email are required")
      return
    }

    let finalCommitteeId = committeeId
    if (isCustom) {
      if (!customName.trim() || !customLevel.trim()) {
        setError("Custom committee name and level are required")
        return
      }
      setSaving(true)
      const createRes = await fetch("/api/committees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: customName.trim(), level: customLevel.trim() }),
      })
      if (!createRes.ok) {
        const data = await createRes.json()
        setError(data.error || "Failed to create committee")
        setSaving(false)
        return
      }
      const newCommittee = await createRes.json()
      finalCommitteeId = newCommittee._id
    }

    if (!finalCommitteeId) {
      setError("Please select or create a committee")
      setSaving(false)
      return
    }

    setSaving(true)
    const res = await fetch("/api/registration", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        conferenceId: id,
        committeeId: finalCommitteeId,
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        organization: organization.trim(),
      }),
    })
    setSaving(false)
    if (!res.ok) {
      const data = await res.json()
      setError(data.error || "Failed to add delegate")
      return
    }
    setSuccess(`${name} registered successfully!`)
    setName(""); setEmail(""); setPhone(""); setOrganization("")
    setCommitteeId(""); setIsCustom(false); setCustomNameState(""); setCustomLevel("")
    setShowForm(false)
    loadData()
  }

  async function handleEditSave(e: React.FormEvent) {
    e.preventDefault()
    if (!editing) return
    setError("")
    setSuccess("")
    setSaving(true)
    const res = await fetch(`/api/registration/${editing}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: editForm.name.trim(),
        email: editForm.email.trim().toLowerCase(),
        phone: editForm.phone.trim(),
        organization: editForm.organization.trim(),
        designation: editForm.designation.trim(),
        committeeId: editForm.committeeId || undefined,
        status: editForm.status,
      }),
    })
    setSaving(false)
    if (!res.ok) {
      const data = await res.json()
      setError(data.error || "Failed to update delegate")
      return
    }
    setSuccess("Delegate updated successfully!")
    setEditing(null)
    loadData()
  }

  async function handleDelete() {
    if (!confirmDelete) return
    setError("")
    setSuccess("")
    setSaving(true)
    const res = await fetch(`/api/registration/${confirmDelete}`, { method: "DELETE" })
    setSaving(false)
    if (!res.ok) {
      const data = await res.json()
      setError(data.error || "Failed to delete delegate")
      setConfirmDelete(null)
      return
    }
    setSuccess("Delegate removed successfully!")
    setConfirmDelete(null)
    loadData()
  }

  const total = registrations.length
  const checkedIn = registrations.filter((r) => r.status === "checked_in").length

  return (
    <div className="flex-1 flex flex-col">
      <header className="border-b bg-white dark:bg-neutral-950">
        <div className="flex h-14 items-center gap-3 px-6">
          <Link href="/admin" className="text-sm text-neutral-500">Conferences</Link>
          <span className="text-neutral-300">/</span>
          <Link href={`/admin/conferences/${id}`} className="text-sm text-neutral-500">{conference?.title || "..."}</Link>
          <span className="text-neutral-300">/</span>
          <span className="text-sm font-medium text-neutral-900 dark:text-white">Delegates</span>
        </div>
      </header>

      <main className="flex-1 p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-lg font-semibold text-neutral-900 dark:text-white">Delegates</h1>
            <p className="text-sm text-neutral-500">{checkedIn} / {total} checked in</p>
          </div>
          <div className="flex gap-2">
            <Button type="button" size="sm" onClick={() => setShowForm(!showForm)}>
              {showForm ? "Cancel" : "Add Delegate"}
            </Button>
          </div>
        </div>

        {error && (
          <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700 mb-4 dark:bg-red-900/20 dark:border-red-800 dark:text-red-400">{error}</div>
        )}
        {success && (
          <div className="rounded-lg bg-green-50 border border-green-200 p-3 text-sm text-green-700 mb-4 dark:bg-green-900/20 dark:border-green-800 dark:text-green-400">{success}</div>
        )}

        {showForm && (
          <form onSubmit={handleSubmit} className="rounded-xl border bg-white p-5 mb-6 space-y-4 dark:bg-neutral-900 dark:border-neutral-700">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-1 dark:text-neutral-300">Name *</label>
                <input type="text" value={name} onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm focus:border-red-500 focus:ring-2 focus:ring-red-500/20 focus:outline-hidden dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100" />
              </div>
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-1 dark:text-neutral-300">Email *</label>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm focus:border-red-500 focus:ring-2 focus:ring-red-500/20 focus:outline-hidden dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100" />
              </div>
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-1 dark:text-neutral-300">Phone</label>
                <input type="text" value={phone} onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm focus:border-red-500 focus:ring-2 focus:ring-red-500/20 focus:outline-hidden dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100" />
              </div>
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-1 dark:text-neutral-300">Organization</label>
                <input type="text" value={organization} onChange={(e) => setOrganization(e.target.value)}
                  className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm focus:border-red-500 focus:ring-2 focus:ring-red-500/20 focus:outline-hidden dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100" />
              </div>
              <div className="col-span-2">
                <label className="block text-sm font-medium text-neutral-700 mb-1 dark:text-neutral-300">Committee *</label>
                <select value={isCustom ? "" : committeeId}
                  onChange={(e) => {
                    if (e.target.value === "__custom__") { setIsCustom(true); setCommitteeId("") }
                    else { setIsCustom(false); setCommitteeId(e.target.value) }
                  }}
                  className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm focus:border-red-500 focus:ring-2 focus:ring-red-500/20 focus:outline-hidden dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100">
                  <option value="">Select a committee</option>
                  {committees.map((c) => (
                    <option key={c._id} value={c._id}>{c.name} ({c.level})</option>
                  ))}
                  <option value="__custom__">+ Add custom committee</option>
                </select>
                {isCustom && (
                  <div className="grid grid-cols-2 gap-3 mt-3">
                    <div>
                      <label className="block text-xs font-medium text-neutral-600 mb-1 dark:text-neutral-400">Name *</label>
                      <input type="text" value={customName} onChange={(e) => setCustomNameState(e.target.value)} placeholder="e.g. Thrissur North Block"
                        className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm focus:border-red-500 focus:ring-2 focus:ring-red-500/20 focus:outline-hidden dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100" />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-neutral-600 mb-1 dark:text-neutral-400">Level *</label>
                      <select value={customLevel} onChange={(e) => setCustomLevel(e.target.value)}
                        className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm focus:border-red-500 focus:ring-2 focus:ring-red-500/20 focus:outline-hidden dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100">
                        <option value="">Select level</option>
                        <option value="central">Central</option>
                        <option value="state">State</option>
                        <option value="district">District</option>
                        <option value="block">Block</option>
                        <option value="mekhala">Mekhala</option>
                      </select>
                    </div>
                  </div>
                )}
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setShowForm(false)}>Cancel</Button>
              <Button type="submit" size="sm" disabled={saving}>{saving ? "Adding..." : "Register Delegate"}</Button>
            </div>
            <p className="text-xs text-neutral-400">New delegates get password: <code className="font-mono bg-neutral-100 dark:bg-neutral-800 px-1 py-0.5 rounded">dyfi@123</code></p>
          </form>
        )}

        {/* Registered Delegates Table */}
        <h2 className="text-sm font-semibold text-neutral-700 mb-3 dark:text-neutral-300">All Registered Delegates</h2>
        <div className="rounded-xl border bg-white dark:bg-neutral-900 dark:border-neutral-700 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-neutral-50 dark:bg-neutral-800 dark:border-neutral-700">
                <th className="text-left px-4 py-3 font-medium text-neutral-600 dark:text-neutral-400">Name</th>
                <th className="text-left px-4 py-3 font-medium text-neutral-600 dark:text-neutral-400">Email</th>
                <th className="text-left px-4 py-3 font-medium text-neutral-600 dark:text-neutral-400">Committee</th>
                <th className="text-left px-4 py-3 font-medium text-neutral-600 dark:text-neutral-400">Status</th>
                <th className="text-right px-4 py-3 font-medium text-neutral-600 dark:text-neutral-400">Actions</th>
              </tr>
            </thead>
            <tbody>
              {registrations.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-neutral-500">No registrations yet.</td></tr>
              ) : (
                registrations.map((reg) => (
                  <tr key={reg._id} className="border-b dark:border-neutral-800">
                    {editing === reg._id ? (
                      <td colSpan={5} className="px-4 py-3 bg-amber-50/40 dark:bg-neutral-800/40">
                        <form onSubmit={handleEditSave} className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-medium text-neutral-600 mb-1 dark:text-neutral-400">Name</label>
                            <input value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                              className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-sm dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100" />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-neutral-600 mb-1 dark:text-neutral-400">Email</label>
                            <input value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} type="email"
                              className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-sm dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100" />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-neutral-600 mb-1 dark:text-neutral-400">Phone</label>
                            <input value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                              className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-sm dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100" />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-neutral-600 mb-1 dark:text-neutral-400">Organization</label>
                            <input value={editForm.organization} onChange={(e) => setEditForm({ ...editForm, organization: e.target.value })}
                              className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-sm dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100" />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-neutral-600 mb-1 dark:text-neutral-400">Designation</label>
                            <input value={editForm.designation} onChange={(e) => setEditForm({ ...editForm, designation: e.target.value })}
                              className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-sm dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100" />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-neutral-600 mb-1 dark:text-neutral-400">Committee</label>
                            <select value={editForm.committeeId} onChange={(e) => setEditForm({ ...editForm, committeeId: e.target.value })}
                              className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-sm dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100">
                              {committees.map((c) => (
                                <option key={c._id} value={c._id}>{c.name} ({c.level})</option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-neutral-600 mb-1 dark:text-neutral-400">Status</label>
                            <select value={editForm.status} onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                              className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-sm dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100">
                              {STATUS_OPTIONS.map((s) => (
                                <option key={s} value={s}>{s.replace("_", " ")}</option>
                              ))}
                            </select>
                          </div>
                          <div className="col-span-2 flex justify-end gap-2 pt-1">
                            <Button type="button" variant="outline" size="sm" onClick={cancelEdit}>Cancel</Button>
                            <Button type="submit" size="sm" disabled={saving}>{saving ? "Saving..." : "Save"}</Button>
                          </div>
                        </form>
                      </td>
                    ) : (
                      <>
                        <td className="px-4 py-3 font-medium text-neutral-900 dark:text-white">{reg.delegate?.name || "—"}</td>
                        <td className="px-4 py-3 text-neutral-500">{reg.delegate?.email || "—"}</td>
                        <td className="px-4 py-3 text-neutral-500">{reg.committee?.name || "—"}</td>
                        <td className="px-4 py-3">
                          <span className={`text-xs rounded-full px-2 py-0.5 ${
                            reg.status === "checked_in"
                              ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                              : reg.status === "approved"
                              ? "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400"
                              : "bg-neutral-100 text-neutral-500"
                          }`}>
                            {reg.status.replace("_", " ")}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-2">
                            <Button type="button" size="sm" variant="outline" onClick={() => startEdit(reg)}>Edit</Button>
                            {confirmDelete === reg._id ? (
                              <span className="flex items-center gap-2">
                                <Button type="button" size="sm" variant="destructive" onClick={handleDelete} disabled={saving}>
                                  {saving ? "..." : "Confirm"}
                                </Button>
                                <Button type="button" size="sm" variant="ghost" onClick={() => setConfirmDelete(null)}>Cancel</Button>
                              </span>
                            ) : (
                              <Button type="button" size="sm" variant="ghost" className="text-red-600 hover:text-red-700" onClick={() => setConfirmDelete(reg._id)}>Delete</Button>
                            )}
                          </div>
                        </td>
                      </>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  )
}