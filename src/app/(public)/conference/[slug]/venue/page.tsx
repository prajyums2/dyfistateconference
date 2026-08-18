import { notFound } from "next/navigation"
import { connectDB } from "@/lib/db/mongoose"
import { Conference } from "@/lib/db/models/Conference"
import VenueMap from "@/components/venue-map-wrapper"
import { ChevronLeft, MapPin, CalendarRange, Navigation, LayoutDashboard, CalendarDays, User } from "lucide-react"

export default async function ConferenceVenuePage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  await connectDB()

  const conference = await Conference.findOne({ slug }).lean()
  if (!conference) notFound()

  const {
    title,
    venue,
    startDate,
    endDate,
    venueLatitude,
    venueLongitude,
    venueGeofenceRadius,
  } = conference

  const hasCoords = venueLatitude != null && venueLongitude != null

  const startLabel = new Date(startDate).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })
  const endLabel = new Date(endDate).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })

  return (
    <div className="min-h-screen bg-surface-dim text-on-surface pb-24">
      {/* TopAppBar */}
      <header className="sticky top-0 z-40 bg-surface border-b border-outline-variant shadow-sm px-4 flex items-center justify-between h-16">
        <a href="/dashboard" className="w-10 h-10 flex items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-container-high transition-colors" aria-label="Go back">
          <ChevronLeft className="w-5 h-5" />
        </a>
        <div className="flex flex-col items-center">
          <h1 className="font-momentum text-lg font-extrabold text-tertiary tracking-tight leading-none">Venue</h1>
          <span className="text-[10px] text-on-surface-variant uppercase tracking-widest mt-1">Delegate Portal</span>
        </div>
        <div className="w-10" />
      </header>

      <main className="flex-1 mx-auto w-full max-w-2xl px-4 pt-6 pb-8 space-y-5">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-primary-container text-primary flex items-center justify-center">
            <MapPin className="w-4.5 h-4.5" />
          </div>
          <div>
            <h1 className="font-momentum text-lg font-extrabold text-tertiary leading-none">Conference Venue</h1>
            <p className="text-xs text-on-surface-variant mt-0.5">{title}</p>
          </div>
        </div>

        <div className="rounded-2xl border border-outline-variant bg-surface p-5 space-y-4 shadow-soft">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-surface-container text-on-surface-variant flex items-center justify-center flex-shrink-0">
              <MapPin className="w-4.5 h-4.5" />
            </div>
            <div>
              <p className="font-momentum text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">Venue</p>
              <h2 className="font-momentum text-sm font-bold text-on-surface mt-0.5">{venue}</h2>
            </div>
          </div>

          <div className="h-px bg-outline-variant/60" />

          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-surface-container text-primary flex items-center justify-center flex-shrink-0">
              <CalendarRange className="w-4.5 h-4.5" />
            </div>
            <div>
              <p className="font-momentum text-[10px] font-extrabold uppercase tracking-widest text-on-surface-variant">Dates</p>
              <p className="text-sm font-semibold text-on-surface mt-0.5">
                {startLabel} – {endLabel}
              </p>
            </div>
          </div>
        </div>

        {hasCoords && (
          <div className="rounded-2xl border border-outline-variant overflow-hidden bg-surface shadow-soft">
            <div className="h-72 relative">
              <VenueMap
                latitude={Number(venueLatitude)}
                longitude={Number(venueLongitude)}
                label={venue}
                geofenceRadius={Number(venueGeofenceRadius || 0)}
              />
            </div>
            {venueGeofenceRadius ? (
              <div className="flex items-start gap-3 p-4 border-t border-outline-variant">
                <div className="w-8 h-8 rounded-xl bg-surface-container text-on-surface-variant flex items-center justify-center flex-shrink-0">
                  <Navigation className="w-4 h-4" />
                </div>
                <p className="text-xs text-on-surface-variant">
                  Check-in happens within a <span className="font-semibold text-on-surface">{venueGeofenceRadius}m</span> radius of this venue using your device GPS.
                </p>
              </div>
            ) : null}
          </div>
        )}
      </main>

      <BottomNav active="venue" slug={slug} />
    </div>
  )
}

function BottomNav({ active, slug }: { active: "dashboard" | "agenda" | "venue" | "profile"; slug: string }) {
  const base = `/conference/${slug}`
  const items = [
    { key: "dashboard" as const, icon: LayoutDashboard, label: "Dashboard", href: "/dashboard" },
    { key: "agenda" as const, icon: CalendarDays, label: "Agenda", href: `${base}/agenda` },
    { key: "venue" as const, icon: MapPin, label: "Venue", href: `${base}/venue` },
    { key: "profile" as const, icon: User, label: "Profile", href: "/dashboard/profile" },
  ]
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 flex justify-around items-center bg-surface px-2 py-3 border-t border-outline-variant shadow-nav max-w-2xl mx-auto">
      {items.map((item) => {
        const isActive = item.key === active
        return (
          <a
            key={item.key}
            href={item.href}
            className={`flex flex-col items-center justify-center px-3 py-1 rounded-xl transition-all active:scale-90 ${
              isActive ? "text-primary bg-primary-container" : "text-on-surface-variant hover:text-primary"
            }`}
          >
            <item.icon className={`w-5 h-5 mb-0.5 ${isActive ? "fill-current" : ""}`} />
            <span className="font-momentum text-[10px] uppercase tracking-widest font-bold">{item.label}</span>
          </a>
        )
      })}
    </nav>
  )
}