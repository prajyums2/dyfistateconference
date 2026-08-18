import { notFound } from "next/navigation"
import { connectDB } from "@/lib/db/mongoose"
import { Conference } from "@/lib/db/models/Conference"
import { Registration } from "@/lib/db/models/Registration"
import { splitTitle } from "@/lib/title-utils"
import Link from "next/link"
import { ChevronLeft, MapPin, CalendarRange, Globe2, ArrowRight } from "lucide-react"

export const dynamic = "force-dynamic"

export default async function ConferencePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  await connectDB()

  const conference = await Conference.findOne({ slug }).lean()
  if (!conference) notFound()

  const start = new Date(conference.startDate)
  const end = new Date(conference.endDate)
  const dateRange = `${start.toLocaleDateString("en-IN", { day: "numeric", month: "short" })} – ${end.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}`

  const delegateCount = await Registration.countDocuments({ conference: conference._id })
  const [heroFirst, heroRest] = splitTitle(conference.title)

  return (
    <div className="min-h-screen bg-surface-dim text-on-surface flex flex-col">
      <header className="bg-surface border-b border-outline-variant">
        <div className="mx-auto max-w-4xl px-4 h-14 flex items-center justify-between">
          <Link href="/" className="text-sm font-medium text-on-surface-variant hover:text-primary flex items-center gap-1">
            <ChevronLeft className="w-4 h-4" /> Home
          </Link>
          <span className="text-xs text-on-surface-variant">{dateRange}</span>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-4xl px-4 py-12">
        <div className="text-center mb-10">
          <span className="inline-flex items-center rounded-full bg-primary-container px-3 py-1 text-xs font-bold uppercase tracking-widest text-on-primary-container mb-5">
            ● {conference.status}
          </span>
          <h1 className="font-momentum leading-[1.04] tracking-tight">
            <span className="block text-4xl sm:text-5xl font-black text-primary">{heroFirst.toUpperCase()}</span>
            <span className="block text-3xl sm:text-4xl font-extrabold text-tertiary mt-2">{heroRest.toUpperCase()}</span>
          </h1>
          <div className="w-14 h-1 bg-primary rounded-full mx-auto mt-6 mb-5" />
          <p className="text-base text-on-surface-variant">{conference.title}</p>
          <p className="text-sm text-on-surface-variant mt-1">{conference.venue}</p>
          <p className="text-sm text-on-surface-variant mt-0.5">
            {start.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}
            {" – "}
            {end.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
          </p>
        </div>

        <div className="rounded-2xl border border-outline-variant bg-surface shadow-soft p-6 mb-8">
          <div className="grid grid-cols-2 gap-y-5 gap-x-4">
            <InfoCell icon={MapPin} label="Venue" value={conference.venue} />
            <InfoCell icon={CalendarRange} label="Dates" value={dateRange} />
            <InfoCell icon={EncircledCount} label="Delegates" value={String(delegateCount)} />
            <InfoCell icon={Globe2} label="Level" value={conference.level} capitalize />
          </div>
        </div>

        <div className="flex flex-col justify-center items-center gap-4">
          <div className="text-center max-w-md">
            <h2 className="font-momentum text-lg font-extrabold text-tertiary">Registration by invitation only</h2>
            <p className="mt-2 text-sm text-on-surface-variant">Delegates receive login credentials from their district committee.</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto items-center">
            <Link
              href="/login"
              className="inline-flex items-center justify-center gap-2 rounded-xl border-2 border-primary px-8 py-3.5 text-sm font-bold text-primary hover:bg-primary hover:text-on-primary transition-all w-full sm:w-auto"
            >
              Delegate Login
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href={`/conference/${slug}/agenda`}
              className="text-sm font-semibold text-primary hover:text-primary-dark"
            >
              View full schedule →
            </Link>
          </div>
        </div>
      </main>
    </div>
  )
}

function InfoCell({ icon: Icon, label, value, capitalize }: { icon: React.ComponentType<{ className?: string }>; label: string; value: string; capitalize?: boolean }) {
  return (
    <div className="flex flex-col min-w-0">
      <div className="flex items-center gap-1.5 mb-1">
        <Icon className="w-3.5 h-3.5 text-primary" />
        <span className="font-momentum text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">{label}</span>
      </div>
      <span className={`text-sm font-semibold text-on-surface truncate ${capitalize ? "capitalize" : ""}`}>{value}</span>
    </div>
  )
}

function EncircledCount({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20c0-3.5 3-5.5 7-5.5s7 2 7 5.5" />
    </svg>
  )
}