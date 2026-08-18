"use client"

import { useState, useEffect, useRef } from "react"
import { useParams, useRouter } from "next/navigation"
import { signIn } from "next-auth/react"
import { getEnhancedPosition } from "@/lib/geo-check"
import { ArrowLeft, BadgeCheck, Check, ChevronRight, Loader2, MapPin, Plus, Search, UserCheck } from "lucide-react"

interface Member { _id: string; name: string; phone: string; isCheckedIn: boolean }
type GeoState = "pending" | "acquiring" | "ready" | "failed"

export default function DelegationCheckInPage() {
  const params = useParams()
  const router = useRouter()
  const token = params.token as string

  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  const [step, setStep] = useState<"select" | "verify" | "done" | "expired" | "location_blocked">("select")
  const [selectedMember, setSelectedMember] = useState<Member | null>(null)
  const [customName, setCustomName] = useState("")
  const [searchQuery, setSearchQuery] = useState("")
  const [phone, setPhone] = useState("")
  const [checkingIn, setCheckingIn] = useState(false)
  const [errMsg, setErrMsg] = useState("")
  const [blockMessage, setBlockMessage] = useState("")
  const geoLock = useRef(false)

  const [geo, setGeo] = useState<GeoState>("pending")
  const [geoData, setGeoData] = useState<any>(null)

  useEffect(() => {
    if (!token) return
    fetch(`/api/checkin/delegation/${token}`)
      .then(async (r) => {
        if (r.status === 410) {
          const d = await r.json()
          setError(d.message || "This QR has expired")
          setStep("expired")
          return null
        }
        if (!r.ok) throw new Error("Invalid link")
        return r.json()
      })
      .then((d) => { if (d) setData(d) })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [token])

  useEffect(() => {
    if (geoLock.current) return
    if (!("geolocation" in navigator)) { setGeo("failed"); return }
    geoLock.current = true
    setGeo("acquiring")
    getEnhancedPosition()
      .then((pos) => {
        setGeoData(pos)
        setGeo(pos.spoofScore > 0 ? "failed" : "ready")
      })
      .catch(() => { setGeo("failed") })
  }, [])

  const members: Member[] = data?.delegation?.members || []
  const filtered = members.filter((m) => !m.isCheckedIn && m.name.toLowerCase().includes(searchQuery.toLowerCase()))
  const checkedInCount = members.filter((m) => m.isCheckedIn).length
  const pendingCount = members.filter((m) => !m.isCheckedIn).length

  async function handleCheckIn() {
    setCheckingIn(true); setErrMsg("")
    const body: any = { phone: phone.trim() }
    if (geoData && geoData.spoofScore === 0) {
      body.latitude = geoData.latitude
      body.longitude = geoData.longitude
      body.accuracy = geoData.accuracy
      body.spoofScore = geoData.spoofScore
      body.spoofReasons = geoData.spoofReasons
    }
    if (selectedMember) {
      body.memberIndex = members.indexOf(selectedMember)
    } else {
      if (!customName.trim()) { setCheckingIn(false); setErrMsg("Enter your name"); return }
      body.name = customName.trim()
    }
    const res = await fetch(`/api/checkin/delegation/${token}`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    })
    setCheckingIn(false)
    if (res.status === 410) { setStep("expired"); return }
    if (res.status === 403) {
      const d = await res.json()
      if (d.error === "location_blocked") {
        setBlockMessage(d.message || "Location check failed.")
        setStep("location_blocked")
        return
      }
    }
    if (!res.ok) { const d = await res.json(); setErrMsg(d.error || "Failed"); return }
    const d = await res.json()
    if (d.email) {
      const si = await signIn("credentials", {
        email: d.email,
        password: "dyfi@123",
        redirect: false,
      })
      if (!si?.error) {
        router.push("/dashboard")
        return
      }
    }
    setStep("done")
  }

  if (loading) return <div className="min-h-screen bg-surface-dim flex items-center justify-center"><Loader2 className="w-5 h-5 animate-spin text-primary" /></div>
  if (error && !step) return <div className="min-h-screen bg-surface-dim flex items-center justify-center"><p className="text-sm text-error">{error}</p></div>

  if (step === "expired") return (
    <div className="min-h-screen bg-error-container/40 flex items-center justify-center px-6">
      <div className="text-center max-w-sm bg-surface rounded-2xl border border-outline-variant p-8 shadow-soft">
        <div className="w-14 h-14 rounded-full bg-error-container flex items-center justify-center mx-auto mb-4">
          <BadgeCheck className="w-7 h-7 text-error" />
        </div>
        <h1 className="font-momentum text-xl font-extrabold text-on-error-container mb-2">QR Expired</h1>
        <p className="text-on-error-container/80 text-sm mb-4">{error || "This check-in QR code is no longer valid."}</p>
        <p className="text-xs text-on-surface-variant">Please ask the venue staff to generate a new QR code for your delegation.</p>
      </div>
    </div>
  )

  if (step === "location_blocked") return (
    <div className="min-h-screen bg-error-container/40 flex items-center justify-center px-6">
      <div className="text-center max-w-sm bg-surface rounded-2xl border border-outline-variant p-8 shadow-soft">
        <div className="w-14 h-14 rounded-full bg-error-container flex items-center justify-center mx-auto mb-4">
          <MapPin className="w-7 h-7 text-error" />
        </div>
        <h1 className="font-momentum text-xl font-extrabold text-on-error-container mb-2">Location Check Failed</h1>
        <p className="text-on-error-container/80 text-sm mb-4">{blockMessage}</p>
        <button onClick={() => setStep("verify")} className="text-sm text-primary underline underline-offset-4">Try again</button>
      </div>
    </div>
  )

  if (step === "done") return (
    <div className="min-h-screen bg-green-50 flex items-center justify-center px-6">
      <div className="text-center max-w-sm bg-surface rounded-2xl border border-green-200 p-8 shadow-soft">
        <div className="w-14 h-14 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4">
          <Check className="w-7 h-7 text-green-700" />
        </div>
        <h1 className="font-momentum text-xl font-extrabold text-green-800 mb-2">Checked In!</h1>
        <p className="text-green-700 text-sm">Welcome to {data?.conference?.title}.</p>
      </div>
    </div>
  )

  const inputCls =
    "w-full rounded-xl border border-outline-variant bg-surface px-4 py-3 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none transition-shadow"

  return (
    <div className="min-h-screen bg-surface-dim text-on-surface flex flex-col">
      <header className="bg-surface border-b border-outline-variant rounded-b-2xl px-4 pt-4 pb-5 shadow-sm">
        <div className="flex items-start gap-4">
          <div className="w-12 h-14 shrink-0 rounded overflow-hidden bg-surface-container flex items-center justify-center">
            <img
              src="/739855454_1494762846024297_5690446040291900008_n.jpeg"
              alt="Conference Logo"
              className="w-full h-full object-cover"
            />
          </div>
          <div>
            <h1 className="font-momentum text-lg font-extrabold text-tertiary tracking-tight leading-tight">{data?.conference?.title}</h1>
            <p className="text-on-surface-variant text-sm mt-1 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5" />
              {data?.conference?.venue}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 mt-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-primary-container text-on-primary-container rounded-full text-[11px] font-bold uppercase tracking-wider">
            <UserCheck className="w-3.5 h-3.5" />
            Delegation
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-surface-container text-on-surface-variant rounded-full text-[11px] font-bold uppercase tracking-wider border border-outline-variant">
            {data?.delegation?.committee?.name}
          </span>
        </div>
      </header>

      {/* Step 1: Select name */}
      {step === "select" && (
        <main className="flex-1 max-w-lg mx-auto w-full p-4">
          <div className="sticky top-2 z-20 bg-surface-dim pb-2 pt-2 rounded-xl px-2">
            <h2 className="font-momentum text-xl font-extrabold text-tertiary mb-3">Select your name</h2>
            <div className="relative">
              <Search className="w-4 h-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2" />
              <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Type your name..." autoFocus
                className="block w-full pl-10 pr-3 py-3 border border-outline-variant rounded-xl leading-5 bg-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-colors shadow-sm text-sm" />
            </div>
          </div>

          <div className="flex flex-col gap-3 mt-3 pb-8">
            {filtered.map((m) => (
              <button key={m._id} onClick={() => { setSelectedMember(m); setStep("verify") }}
                className="w-full bg-surface border border-outline-variant rounded-xl p-4 flex items-center gap-4 hover:border-primary transition-colors shadow-sm text-left group active:scale-[0.99]">
                <div className="w-9 h-9 rounded-full bg-surface-container flex items-center justify-center font-momentum font-bold text-tertiary shrink-0">
                  {m.name.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-tertiary truncate group-hover:text-primary transition-colors">{m.name}</p>
                  <p className="text-xs text-on-surface-variant truncate mt-0.5">{m.phone || "No phone on record"}</p>
                </div>
                <ChevronRight className="w-4 h-4 text-outline-variant group-hover:text-primary transition-colors" />
              </button>
            ))}

            {searchQuery && filtered.length === 0 && (
              <button onClick={() => { setCustomName(searchQuery); setSelectedMember(null); setStep("verify") }}
                className="w-full rounded-xl border-2 border-dashed border-amber-300 bg-amber-50/50 px-4 py-3.5 text-sm text-amber-700 hover:border-amber-500 transition-all flex items-center gap-3 text-left">
                <div className="w-9 h-9 rounded-full bg-amber-100 flex items-center justify-center shrink-0">
                  <Plus className="w-4 h-4 text-amber-600" />
                </div>
                <div>
                  <p className="font-semibold">Add &quot;{searchQuery}&quot;</p>
                  <p className="text-xs text-amber-500">Not in the list? Register as new delegate</p>
                </div>
              </button>
            )}
            {!searchQuery && <p className="text-xs text-on-surface-variant/70 text-center py-6">Start typing your name above</p>}
          </div>

          <div className="text-center text-xs text-on-surface-variant flex items-center justify-center gap-2 mb-6">
            <span className="flex items-center gap-1 text-green-700"><span className="w-2 h-2 rounded-full bg-green-700 inline-block" /> {checkedInCount} checked in</span>
            <span>·</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-outline inline-block" /> {pendingCount} pending</span>
          </div>
        </main>
      )}

      {/* Step 2: Phone + Signature */}
      {step === "verify" && (
        <main className="flex-1 max-w-lg mx-auto w-full p-4 flex flex-col justify-center">
          <button onClick={() => setStep("select")} className="inline-flex items-center gap-1 text-xs text-on-surface-variant mb-4 hover:text-primary transition-colors">
            <ArrowLeft className="w-3.5 h-3.5" /> Back
          </button>
          <div className="rounded-2xl border border-outline-variant bg-surface p-6 space-y-5 shadow-soft">
            <div className="text-center">
              <div className="w-14 h-14 rounded-full bg-primary-container flex items-center justify-center mx-auto mb-2">
                <span className="font-momentum text-xl font-bold text-primary">{selectedMember ? selectedMember.name.charAt(0) : customName.charAt(0)}</span>
              </div>
              <p className="font-momentum font-bold text-tertiary">{selectedMember ? selectedMember.name : customName}</p>
              {selectedMember?.phone && <p className="text-xs text-on-surface-variant mt-0.5">{selectedMember.phone}</p>}
            </div>

            <div className="space-y-1.5">
              <label className="block pl-1 font-momentum text-xs font-extrabold uppercase tracking-wider text-on-surface-variant">Phone Number *</label>
              <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)}
                placeholder="Enter your phone number" autoFocus
                className={inputCls} />
            </div>

            {data?.delegation?.checkInTokenExpiresAt && (
              <div className="flex items-center gap-1.5 text-[11px] text-on-surface-variant/70 justify-center">
                <span>QR expires {new Date(data.delegation.checkInTokenExpiresAt).toLocaleDateString()}</span>
              </div>
            )}

            <GPSStatus state={geo} data={geoData} />

            {errMsg && <p className="text-xs text-error text-center">{errMsg}</p>}

            <button onClick={handleCheckIn} disabled={checkingIn || !phone.trim()}
              className="w-full rounded-xl bg-primary text-on-primary py-3.5 text-sm font-bold uppercase tracking-wider hover:bg-primary-dark disabled:opacity-50 transition-all">
              {checkingIn ? "Checking in..." : selectedMember ? "Check In" : "Register & Check In"}
            </button>
          </div>
        </main>
      )}
    </div>
  )
}

function GPSStatus({ state, data }: { state: GeoState; data: any }) {
  if (state === "acquiring") return (
    <div className="flex items-center gap-2 text-xs text-amber-600 justify-center">
      <span className="inline-block w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
      Acquiring GPS location...
    </div>
  )
  if (state === "failed") return (
    <div className="text-xs text-error text-center">
      GPS unavailable. Check-in requires location access at the venue.
    </div>
  )
  if (state === "ready" && data) return (
    <div className="text-[11px] text-green-600 text-center">
      GPS verified ({data.accuracy}m accuracy)
    </div>
  )
  return null
}