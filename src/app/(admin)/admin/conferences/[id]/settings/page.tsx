"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import VenueMapPicker from "@/components/venue-map-picker-wrapper"

interface Conference {
  _id: string
  title: string
  level: string
  description: string
  venue: string
  startDate: string
  endDate: string
  status: string
  accessCode: string
  venueLatitude?: number | null
  venueLongitude?: number | null
  venueGeofenceRadius?: number | null
  settings: {
    allowPublicRegistration: boolean
    requireAccessCode: boolean
  }
}

export default function ConferenceSettingsPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const router = useRouter()
  const [id, setId] = useState<string>("")
  const [conf, setConf] = useState<Conference | null>(null)
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [venue, setVenue] = useState("")
  const [startDate, setStartDate] = useState("")
  const [endDate, setEndDate] = useState("")
  const [status, setStatus] = useState("draft")
  const [venueLatitude, setVenueLatitude] = useState<number | null>(null)
  const [venueLongitude, setVenueLongitude] = useState<number | null>(null)
  const [venueGeofenceRadius, setVenueGeofenceRadius] = useState<number | null>(null)
  const [hasVenueCoords, setHasVenueCoords] = useState(false)
  const [allowPublicRegistration, setAllowPublicRegistration] = useState(false)
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    params.then((p) => setId(p.id))
  }, [params])

  useEffect(() => {
    if (!id) return
    fetch(`/api/conferences/${id}`)
      .then((r) => r.json())
      .then((data) => {
        setConf(data)
        setTitle(data.title)
        setDescription(data.description || "")
        setVenue(data.venue)
        setStartDate(data.startDate?.split("T")[0] || "")
        setEndDate(data.endDate?.split("T")[0] || "")
        setStatus(data.status)
        if (data.venueLatitude != null && data.venueLongitude != null) {
          setVenueLatitude(Number(data.venueLatitude))
          setVenueLongitude(Number(data.venueLongitude))
          setHasVenueCoords(true)
        }
        setVenueGeofenceRadius(data.venueGeofenceRadius != null ? Number(data.venueGeofenceRadius) : 500)
        setAllowPublicRegistration(!!data.settings?.allowPublicRegistration)
      })
  }, [id])

  function handlePick(lat: number, lng: number) {
    setVenueLatitude(lat)
    setVenueLongitude(lng)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError("")
    setLoading(true)

    const body: Record<string, unknown> = { title, description, venue, startDate, endDate, status }
    if (venueLatitude != null && venueLongitude != null) {
      body.venueLatitude = venueLatitude
      body.venueLongitude = venueLongitude
    }
    body.venueGeofenceRadius = venueGeofenceRadius ?? 500
    body.settings = { allowPublicRegistration }

    const res = await fetch(`/api/conferences/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })

    setLoading(false)
    if (!res.ok) {
      const data = await res.json()
      setError(data.error || "Failed to update")
      return
    }

    router.refresh()
  }

  async function regenerateCode() {
    const res = await fetch(`/api/conferences/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ regenerateAccessCode: true }),
    })
    if (res.ok) {
      const data = await res.json()
      setConf(data)
    }
  }

  if (!conf) {
    return (
      <div className="flex-1 p-6">
        <p className="text-neutral-500">Loading...</p>
      </div>
    )
  }

  return (
    <div className="flex-1 flex flex-col">
      <header className="border-b bg-white dark:bg-neutral-950">
        <div className="flex h-14 items-center gap-3 px-6">
          <Link href="/admin" className="text-sm text-neutral-500 hover:text-neutral-700 dark:hover:text-neutral-300">Conferences</Link>
          <span className="text-neutral-300 dark:text-neutral-600">/</span>
          <Link href={`/admin/conferences/${id}`} className="text-sm text-neutral-500 hover:text-neutral-700 dark:hover:text-neutral-300">{conf.title}</Link>
          <span className="text-neutral-300 dark:text-neutral-600">/</span>
          <span className="text-sm font-medium text-neutral-900 dark:text-white">Settings</span>
        </div>
      </header>

      <main className="flex-1 p-6 max-w-2xl">
        <form onSubmit={handleSubmit} className="space-y-5">
          {error && (
            <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700 dark:bg-red-900/20 dark:border-red-800 dark:text-red-400">{error}</div>
          )}

          <div>
            <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">Title</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} className="block w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-sm focus:border-red-500 focus:ring-2 focus:ring-red-500/20 focus:outline-hidden dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100" required />
          </div>

          <div>
            <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">Description</label>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} className="block w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-sm focus:border-red-500 focus:ring-2 focus:ring-red-500/20 focus:outline-hidden dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100" />
          </div>

          <div>
            <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">Venue</label>
            <input value={venue} onChange={(e) => setVenue(e.target.value)} className="block w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-sm focus:border-red-500 focus:ring-2 focus:ring-red-500/20 focus:outline-hidden dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100" required />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">Start date</label>
              <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="block w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-sm focus:border-red-500 focus:ring-2 focus:ring-red-500/20 focus:outline-hidden dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">End date</label>
              <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="block w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-sm focus:border-red-500 focus:ring-2 focus:ring-red-500/20 focus:outline-hidden dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100" required />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">Status</label>
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="block w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-sm focus:border-red-500 focus:ring-2 focus:ring-red-500/20 focus:outline-hidden dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100">
              <option value="draft">Draft</option>
              <option value="upcoming">Upcoming</option>
              <option value="live">Live</option>
              <option value="completed">Completed</option>
            </select>
            {status === "upcoming" || status === "live" ? (
              <p className="mt-1.5 text-xs text-neutral-500">Only one conference can be active at a time. Setting this to {status === "live" ? "Live" : "Upcoming"} will switch all other conferences to Draft.</p>
            ) : null}
          </div>

          {hasVenueCoords && (
            <div>
              <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">Check-in location (tap the map or drag the pin)</label>
              <VenueMapPicker latitude={venueLatitude} longitude={venueLongitude} radius={venueGeofenceRadius} onPick={handlePick} />
              <p className="mt-1.5 text-xs text-neutral-500">Delegates must be within this radius when checking in via the credential form.</p>
            </div>
          )}

          {hasVenueCoords && (
            <div>
              <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">Geofence radius (meters)</label>
              <div className="flex items-center gap-3">
                <input type="number" min={50} step={50} value={venueGeofenceRadius ?? 500} onChange={(e) => setVenueGeofenceRadius(e.target.value ? Number(e.target.value) : null)} className="block w-40 rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-sm focus:border-red-500 focus:ring-2 focus:ring-red-500/20 focus:outline-hidden dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100" />
                <span className="text-xs text-neutral-500">Default: 500 m</span>
              </div>
            </div>
          )}

          <div className="rounded-lg border p-4 dark:border-neutral-700">
            <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">Access Code</label>
            <div className="flex items-center gap-3">
              <code className="rounded-md bg-neutral-100 px-3 py-1.5 text-sm font-mono dark:bg-neutral-800">{conf.accessCode}</code>
              <button type="button" onClick={regenerateCode} className="text-xs font-medium text-red-600 hover:text-red-700">Regenerate</button>
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <Button type="submit" disabled={loading}>{loading ? "Saving..." : "Save Changes"}</Button>
            <Link href={`/admin/conferences/${id}`} className="text-sm font-medium text-neutral-600 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-200">Cancel</Link>
          </div>

          <div className="rounded-lg border p-4 dark:border-neutral-700">
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <div>
                <p className="text-sm font-medium text-neutral-700 dark:text-neutral-300">Allow public registration</p>
                <p className="text-xs text-neutral-500 mt-0.5">
                  When on, anyone can apply via the public Register page. Applications queue to the Registration Committee for approval.
                </p>
              </div>
              <input
                type="checkbox"
                checked={allowPublicRegistration}
                onChange={(e) => setAllowPublicRegistration(e.target.checked)}
                className="h-5 w-5 rounded border-neutral-300 text-red-600 focus:ring-red-500"
              />
            </label>
          </div>
        </form>
      </main>
    </div>
  )
}
