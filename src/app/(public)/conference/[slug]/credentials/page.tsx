"use client"

import { useState, useEffect, useRef } from "react"
import { useParams, useRouter } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"
import { getEnhancedPosition } from "@/lib/geo-check"
import { Check, ChevronDown, ChevronLeft, ChevronRight, Loader2, MapPin, MapPinOff, AlertCircle } from "lucide-react"

interface FormField {
  label: string
  key: string
  type: string
  required: boolean
  options?: string[]
  section?: string
  placeholder?: string
}

type GeoState = "pending" | "acquiring" | "ready" | "failed"

const NATIVE_INPUT_TYPES = ["number", "tel", "email"]

export default function CredentialsPage() {
  const params = useParams()
  const router = useRouter()
  const slug = params.slug as string

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [fields, setFields] = useState<FormField[]>([])
  const [formData, setFormData] = useState<Record<string, string>>({})
  const [existing, setExisting] = useState<any>(null)
  const [saving, setSaving] = useState(false)
  const [success, setSuccess] = useState("")
  const [conferenceId, setConferenceId] = useState("")

  // Validation state
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  // Wizard State
  const [step, setStep] = useState(0)
  const [direction, setDirection] = useState(0)

  const [geo, setGeo] = useState<GeoState>("pending")
  const [geoData, setGeoData] = useState<any>(null)
  const geoLock = useRef(false)

  // Group fields by section for the wizard
  const sections = [...new Set(fields.map((f) => f.section).filter(Boolean))] as string[]
  const currentSection = sections[step] || ""
  const visibleFields = fields.filter((f) => f.section === currentSection)

  useEffect(() => {
    if (!slug) return
    fetch(`/api/public/conferences/${slug}`)
      .then((r) => r.json())
      .then((conf) => {
        const confId = conf?.conference?._id
        if (!confId) { setError("Conference not found"); return }
        setConferenceId(confId)
        return fetch(`/api/conferences/${confId}/credentials`)
      })
      .then((r) => {
        if (!r) return
        if (r.status === 401) { router.push("/login"); return }
        return r.json()
      })
      .then((data) => {
        if (!data) return
        setFields(data.formFields || [])
        if (data.submission) {
          setExisting(data.submission)
          setFormData(data.submission.data || {})
        }
      })
      .catch(() => setError("Failed to load conference data"))
      .finally(() => setLoading(false))
  }, [slug, router])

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
      .catch(() => setGeo("failed"))
  }, [])

  // Validates a single field against its config + type rules.
  function validateField(f: FormField, value: string): string {
    const v = (value || "").trim()
    if (f.required && !v) return `ദയവായി പൂരിപ്പിക്കുക: ${f.label}`
    if (!v) return ""
    if (f.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return `സാധുവായ ഇമെയിൽ നൽകുക: ${f.label}`
    if (f.type === "tel" && v.replace(/\D/g, "").length < 10) return `സാധുവായ ഫോൺ നമ്പർ നൽകുക: ${f.label}`
    if (f.type === "number" && Number.isNaN(Number(v))) return `സംഖ്യ നൽകുക: ${f.label}`
    return ""
  }

  // Validate the visible section before sliding to the next (or submitting).
  function validateVisible(): boolean {
    const errs: Record<string, string> = {}
    for (const f of visibleFields) {
      const msg = validateField(f, formData[f.key] || "")
      if (msg) errs[f.key] = msg
    }
    setFieldErrors(errs)
    return Object.keys(errs).length === 0
  }

  function handleNext() {
    if (!validateVisible()) return
    setError("")
    setDirection(1)
    setStep((s) => s + 1)
  }

  function handleBack() {
    setError("")
    setFieldErrors({})
    setDirection(-1)
    setStep((s) => s - 1)
  }

  async function handleSubmit() {
    if (!validateVisible()) return

    setSaving(true)
    setError("")

    const body: Record<string, unknown> = { data: formData }
    if (geoData && geoData.spoofScore === 0) {
      body.latitude = geoData.latitude
      body.longitude = geoData.longitude
      body.accuracy = geoData.accuracy
      body.spoofScore = geoData.spoofScore
      body.spoofReasons = geoData.spoofReasons
    }

    const res = await fetch(`/api/conferences/${conferenceId}/credentials`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })

    setSaving(false)
    if (!res.ok) {
      const d = await res.json()
      if (d.error === "location_blocked") {
        setError(d.message || "Location check failed.")
        setGeo("failed")
      } else {
        setError(d.error || "Failed to save credentials")
      }
      return
    }

    setSuccess("Credentials submitted successfully! You are checked in.")
    setTimeout(() => router.push("/dashboard"), 2000)
  }

  // Animation variants
  const slideVariants = {
    enter: (dir: number) => ({ x: dir > 0 ? 50 : -50, opacity: 0 }),
    center: { zIndex: 1, x: 0, opacity: 1 },
    exit: (dir: number) => ({ zIndex: 0, x: dir < 0 ? 50 : -50, opacity: 0 }),
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-surface-dim flex flex-col items-center justify-center space-y-4">
        <Loader2 className="w-7 h-7 animate-spin text-primary" />
        <p className="text-on-surface-variant text-sm font-malayalam">ലോഡ് ചെയ്യുന്നു...</p>
      </div>
    )
  }

  if (error && !fields.length) {
    return (
      <div className="min-h-screen bg-surface-dim flex items-center justify-center p-4">
        <div className="text-center max-w-sm w-full bg-surface border border-outline-variant p-8 rounded-2xl shadow-soft">
          <div className="w-16 h-16 bg-error-container text-error rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-8 h-8" />
          </div>
          <h1 className="font-momentum text-xl font-extrabold text-on-surface mb-2 font-malayalam">പിശക്</h1>
          <p className="text-sm text-on-surface-variant font-malayalam">{error}</p>
        </div>
      </div>
    )
  }

  if (existing) {
    const submittedAt = existing.submittedAt ? new Date(existing.submittedAt) : null
    return (
      <div className="min-h-screen bg-surface-dim flex items-center justify-center p-4">
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="bg-surface border border-outline-variant rounded-2xl p-8 max-w-sm w-full text-center shadow-soft"
        >
          <div className="w-20 h-20 bg-green-100 text-green-700 rounded-full flex items-center justify-center mx-auto mb-6">
            <Check className="w-10 h-10" />
          </div>
          <h1 className="font-momentum text-2xl font-extrabold text-on-surface mb-2 font-malayalam">ഇതിനകം സമർപ്പിച്ചു!</h1>
          <p className="text-on-surface-variant text-sm mb-2 font-malayalam">
            നിങ്ങളുടെ ക്രെഡൻഷ്യൽ റിപ്പോർട്ട് ഇതിനകം സമർപ്പിച്ചു. ഒരു ഡെലിഗേറ്റിന് ഒരു സമർപ്പണം മാത്രമേ അനുവദനീയമായിട്ടുള്ളൂ.
          </p>
          {submittedAt && (
            <p className="text-xs text-on-surface-variant/70 font-malayalam mb-8">
              സമർപ്പിച്ച തീയതി: {submittedAt.toLocaleString("en-IN")}
            </p>
          )}
          <button
            onClick={() => router.push("/dashboard")}
            className="w-full h-12 rounded-xl bg-primary hover:bg-primary-dark text-on-primary font-bold uppercase tracking-wider transition-colors"
          >
            ഡാഷ്ബോർഡിലേക്ക് പോകുക
          </button>
        </motion.div>
      </div>
    )
  }

  if (success) {
    return (
      <div className="min-h-screen bg-surface-dim flex items-center justify-center p-4">
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="bg-surface border border-outline-variant rounded-2xl p-8 max-w-sm w-full text-center shadow-soft"
        >
          <div className="w-20 h-20 bg-green-100 text-green-700 rounded-full flex items-center justify-center mx-auto mb-6">
            <Check className="w-10 h-10" />
          </div>
          <h1 className="font-momentum text-2xl font-extrabold text-on-surface mb-2 font-malayalam">വിജയിച്ചു!</h1>
          <p className="text-on-surface-variant text-sm mb-8 font-malayalam">നിങ്ങളുടെ വിവരങ്ങൾ സമർപ്പിച്ചു. ചെക്ക്-ഇൻ പൂർത്തിയായി.</p>
          <button
            onClick={() => router.push("/dashboard")}
            className="w-full h-12 rounded-xl bg-primary hover:bg-primary-dark text-on-primary font-bold uppercase tracking-wider transition-colors"
          >
            ഡാഷ്ബോർഡിലേക്ക് പോകുക
          </button>
        </motion.div>
      </div>
    )
  }

  const inputBase =
    "w-full bg-surface-container-low border border-outline-variant rounded-xl px-4 py-3 text-[15px] text-on-surface placeholder:text-on-surface-variant/50 focus:border-primary focus:ring-1 focus:ring-primary/30 focus:bg-surface focus:outline-none transition-all"
  const inputErrorCls = "border-error focus:border-error focus:ring-error/30"

  return (
    <div className="min-h-screen bg-surface-container-low text-on-surface pb-24">
      {/* Sticky Progress Header */}
      <header className="fixed top-0 left-0 w-full z-50 bg-surface shadow-sm border-b border-outline-variant">
        <div className="flex items-center justify-between px-4 h-16">
          <button
            onClick={() => (step === 0 ? router.push("/dashboard") : handleBack())}
            className="flex items-center justify-center w-10 h-10 rounded-full hover:bg-surface-container-high transition-colors active:scale-95 text-on-surface-variant"
            aria-label="Go back"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div className="flex-1 flex flex-col items-center justify-center text-center">
            <span className="font-momentum text-[10px] tracking-widest text-on-surface-variant uppercase font-extrabold mb-0.5">
              Step {step + 1} of {sections.length}
            </span>
            <h1 className="font-malayalam-display text-lg font-extrabold text-tertiary leading-tight">{currentSection}</h1>
          </div>
          <GPSBadge state={geo} />
        </div>

        {/* Progress Bar */}
        <div className="w-full px-4 py-3 bg-surface-bright flex gap-1 border-t border-outline-variant">
          {sections.map((_, i) => (
            <div
              key={i}
              className={[
                "h-1.5 flex-1 rounded-full overflow-hidden",
                i === 0 ? "rounded-l-full" : "",
                i === sections.length - 1 ? "rounded-r-full" : "",
              ].join(" ")}
            >
              <motion.div
                initial={false}
                animate={{ width: i < step ? "100%" : i === step ? "50%" : "0%" }}
                className="h-full bg-primary rounded-full"
              />
            </div>
          ))}
        </div>
      </header>

      {/* Wizard Content */}
      <main className="flex-1 w-full max-w-2xl mx-auto px-4 pt-32 pb-8 overflow-hidden">
        {error && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-6 rounded-2xl bg-error-container/60 border border-error-container p-4 text-sm text-on-error-container flex items-start gap-3">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <span className="font-malayalam">{error}</span>
          </motion.div>
        )}

        <div className="bg-surface rounded-2xl shadow-sm border border-outline-variant p-5 sm:p-6">
          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={step}
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              className="space-y-6"
            >
              {visibleFields.map((field) => {
                const hasError = !!fieldErrors[field.key]
                const fieldInputClass = `${inputBase} ${hasError ? inputErrorCls : ""}`
                return (
                  <div key={field.key}>
                    <label className="font-malayalam block text-[13px] font-bold text-on-surface-variant tracking-[0.03em] mb-2">
                      {field.label} {field.required && <span className="text-primary ml-1">*</span>}
                    </label>

                    {field.type === "select" ? (
                      <div className="relative">
                        <select
                          value={formData[field.key] || ""}
                          onChange={(e) => {
                            setFormData({ ...formData, [field.key]: e.target.value })
                            if (fieldErrors[field.key]) {
                              const msg = validateField(field, e.target.value)
                              setFieldErrors((prev) => ({ ...prev, [field.key]: msg }))
                            }
                          }}
                          className={`${fieldInputClass} appearance-none pr-10 font-malayalam`}
                        >
                          <option value="" disabled className="text-on-surface-variant/60">തിരഞ്ഞെടുക്കുക...</option>
                          {field.options?.map((opt) => (
                            <option key={opt} value={opt}>{opt}</option>
                          ))}
                        </select>
                        <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-on-surface-variant pointer-events-none" />
                      </div>
                    ) : field.type === "textarea" ? (
                      <textarea
                        value={formData[field.key] || ""}
                        onChange={(e) => {
                          setFormData({ ...formData, [field.key]: e.target.value })
                          if (fieldErrors[field.key]) {
                            setFieldErrors((prev) => ({ ...prev, [field.key]: validateField(field, e.target.value) }))
                          }
                        }}
                        rows={4}
                        placeholder={field.placeholder || ""}
                        className={`${fieldInputClass} resize-none font-malayalam`}
                      />
                    ) : field.type === "yesno" ? (
                      <div className="grid grid-cols-2 gap-3">
                        {["അതെ (Yes)", "ഇല്ല (No)"].map((opt, i) => {
                          const valueToSave = i === 0 ? "Yes" : "No"
                          const isSelected = formData[field.key] === valueToSave
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => {
                                setFormData({ ...formData, [field.key]: valueToSave })
                                if (fieldErrors[field.key]) {
                                  setFieldErrors((prev) => ({ ...prev, [field.key]: "" }))
                                }
                              }}
                              className={`flex items-center justify-center p-4 rounded-xl border font-malayalam text-sm font-semibold transition-all ${hasError ? "border-error" : ""} ${
                                isSelected
                                  ? "border-primary bg-primary-container text-on-primary-container shadow-sm"
                                  : "border-outline-variant bg-surface-container-low text-on-surface-variant hover:border-primary/40 hover:text-on-surface"
                              }`}
                            >
                              {opt}
                            </button>
                          )
                        })}
                      </div>
                    ) : field.type === "date" ? (
                      <input
                        type="date"
                        value={formData[field.key] || ""}
                        onChange={(e) => {
                          setFormData({ ...formData, [field.key]: e.target.value })
                          if (fieldErrors[field.key]) {
                            setFieldErrors((prev) => ({ ...prev, [field.key]: validateField(field, e.target.value) }))
                          }
                        }}
                        className={fieldInputClass}
                      />
                    ) : (
                      <input
                        type={NATIVE_INPUT_TYPES.includes(field.type) ? field.type : "text"}
                        inputMode={field.type === "number" ? "numeric" : field.type === "tel" ? "tel" : undefined}
                        value={formData[field.key] || ""}
                        onChange={(e) => {
                          setFormData({ ...formData, [field.key]: e.target.value })
                          if (fieldErrors[field.key]) {
                            setFieldErrors((prev) => ({ ...prev, [field.key]: validateField(field, e.target.value) }))
                          }
                        }}
                        placeholder={field.placeholder || ""}
                        className={`${fieldInputClass} font-malayalam`}
                      />
                    )}

                    {hasError && (
                      <p className="mt-2 text-xs text-error font-malayalam flex items-center gap-1.5">
                        <span className="w-1 h-1 rounded-full bg-error inline-block" />
                        {fieldErrors[field.key]}
                      </p>
                    )}
                  </div>
                )
              })}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      {/* Floating Action Bar */}
      <div className="fixed bottom-0 left-0 right-0 bg-surface border-t border-outline-variant p-4 pb-safe z-50 shadow-nav">
        <div className="max-w-2xl mx-auto flex items-center gap-4">
          <button
            type="button"
            onClick={handleBack}
            disabled={step === 0 || saving}
            className="flex flex-row items-center justify-center text-on-surface-variant font-semibold border border-outline px-6 py-3 rounded-xl hover:bg-surface-container-low transition-colors disabled:opacity-40 font-malayalam"
          >
            <ChevronLeft className="w-4 h-4 mr-1" />
            പുറകോട്ട്
          </button>

          {step < sections.length - 1 ? (
            <button
              type="button"
              onClick={handleNext}
              className="flex-1 flex flex-row items-center justify-center bg-primary hover:bg-primary-dark text-on-primary rounded-xl px-6 py-3.5 font-bold transition-opacity active:scale-[0.98] font-malayalam"
            >
              അടുത്തത്
              <ChevronRight className="w-4 h-4 ml-1.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={saving}
              className="flex-1 flex flex-row items-center justify-center bg-green-600 hover:bg-green-700 text-white rounded-xl px-6 py-3.5 font-bold transition-colors active:scale-[0.98] disabled:opacity-60 font-malayalam"
            >
              {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : "സമർപ്പിക്കുക"}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

function GPSBadge({ state }: { state: GeoState }) {
  if (state === "pending" || state === "acquiring") {
    return (
      <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
        <Loader2 className="w-3 h-3 animate-spin" />
        <span className="font-momentum text-[9px] font-bold uppercase tracking-wider">GPS</span>
      </div>
    )
  }
  if (state === "failed") {
    return (
      <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-50 text-red-600 border border-red-200">
        <MapPinOff className="w-3 h-3" />
        <span className="font-momentum text-[9px] font-bold uppercase tracking-wider">GPS Error</span>
      </div>
    )
  }
  return (
    <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-green-100 text-green-800 border border-green-200 shadow-sm">
      <MapPin className="w-3 h-3" />
      <span className="font-momentum text-[9px] font-bold uppercase tracking-wider">GPS Active</span>
    </div>
  )
}