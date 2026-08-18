import { redirect, notFound } from "next/navigation"
import { auth } from "@/lib/auth/auth"
import { connectDB } from "@/lib/db/mongoose"
import { Conference } from "@/lib/db/models/Conference"
import { Registration } from "@/lib/db/models/Registration"
import { Delegation } from "@/lib/db/models/Delegation"
import { Motion } from "@/lib/db/models/Motion"
import Link from "next/link"
import VenueMap from "@/components/venue-map-wrapper"
import { conferenceSections } from "@/lib/conference-sections"
import { getConferenceAccess } from "@/lib/api-helpers"

export default async function ConferenceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const session = await auth()
  if (!session) redirect("/login")
  await connectDB()

  const conference = await Conference.findById(id).populate("admins", "name email").lean()
  if (!conference) notFound()

  // Committee members don't get the all-areas overview — they land on their
  // own committee's dedicated dashboard (compartmentalised access).
  const { isSuperAdmin, isConferenceAdmin, committeeTypes } = await getConferenceAccess(
    session.user.id,
    id
  )
  if (!isSuperAdmin && !isConferenceAdmin) {
    const firstType = committeeTypes[0]
    if (firstType) redirect(`/admin/conferences/${id}/committee/${firstType}`)
    redirect("/admin")
  }

  const registrations = await Registration.countDocuments({ conference: id })
  const checkedIn = await Registration.countDocuments({ conference: id, status: "checked_in" })
  const tm = await Delegation.aggregate([{ $match: { conference: conference._id } }, { $project: { count: { $size: "$members" } } }, { $group: { _id: null, total: { $sum: "$count" } } }])
  const delegationMembers = tm[0]?.total || 0
  const cm = await Delegation.aggregate([{ $match: { conference: conference._id } }, { $unwind: "$members" }, { $match: { "members.isCheckedIn": true } }, { $count: "total" }])
  const delegationCheckedIn = cm[0]?.total || 0
  const motionsCount = await Motion.countDocuments({ conference: id })
  const liveMotions = await Motion.countDocuments({ conference: id, status: { $in: ["presented", "amending"] } })

  const sc: Record<string, string> = {
    draft: "bg-neutral-100 text-neutral-700", upcoming: "bg-blue-100 text-blue-700",
    live: "bg-green-100 text-green-700", completed: "bg-neutral-100 text-neutral-500",
  }

  const sections = conferenceSections(id)

  return (
    <div className="flex-1 flex flex-col">
      <header className="border-b bg-white dark:bg-neutral-950">
        <div className="flex h-14 items-center justify-between px-6">
          <div className="flex items-center gap-3">
            <Link href="/admin" className="text-sm text-neutral-500">Conferences</Link>
            <span className="text-neutral-300 dark:text-neutral-600">/</span>
            <span className="text-sm font-medium text-neutral-900 truncate max-w-xs dark:text-white">{conference.title}</span>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="rounded-full bg-amber-100 text-amber-700 px-2.5 py-0.5 capitalize">
              Stage: {conference.currentStage?.replace(/_/g, " ") || "registration"}
            </span>
            <span className={`rounded-full px-2.5 py-0.5 capitalize ${sc[conference.status]}`}>{conference.status}</span>
          </div>
        </div>
      </header>

      <main className="flex-1 p-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-neutral-900 dark:text-white">{conference.title}</h1>
          <p className="mt-1 text-sm text-neutral-500">
            {conference.venue} &middot;{" "}
            {new Date(conference.startDate).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}
            {" - "}
            {new Date(conference.endDate).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-8">
          <div className="rounded-xl border bg-white p-5 dark:bg-neutral-900">
            <p className="text-xs font-medium text-neutral-500 uppercase tracking-wider">Delegation Members</p>
            <p className="mt-1 text-3xl font-bold text-neutral-900 dark:text-white">{delegationMembers}</p>
            <p className="text-xs text-neutral-400">{delegationCheckedIn} checked in</p>
          </div>
          <div className="rounded-xl border bg-white p-5 dark:bg-neutral-900">
            <p className="text-xs font-medium text-neutral-500 uppercase tracking-wider">Registrations</p>
            <p className="mt-1 text-3xl font-bold text-neutral-900 dark:text-white">{registrations}</p>
            <p className="text-xs text-neutral-400">{checkedIn} checked in</p>
          </div>
          <div className="rounded-xl border bg-white p-5 dark:bg-neutral-900">
            <p className="text-xs font-medium text-neutral-500 uppercase tracking-wider">Motions</p>
            <p className="mt-1 text-3xl font-bold text-neutral-900 dark:text-white">{motionsCount}</p>
            <p className="text-xs text-neutral-400">{liveMotions} live</p>
          </div>
          <div className="rounded-xl border bg-white p-5 dark:bg-neutral-900">
            <p className="text-xs font-medium text-neutral-500 uppercase tracking-wider">Access Code</p>
            <p className="mt-1 text-3xl font-bold font-mono text-neutral-900 dark:text-white">{conference.accessCode}</p>
          </div>
        </div>

        {conference.venueLatitude && conference.venueLongitude && (
          <div className="mb-8">
            <h2 className="text-sm font-semibold text-neutral-700 mb-3 dark:text-neutral-300">Venue Location</h2>
            <div className="rounded-xl border overflow-hidden h-64">
              <VenueMap
                latitude={conference.venueLatitude}
                longitude={conference.venueLongitude}
                label={conference.venue}
              />
            </div>
            {conference.venueGeofenceRadius && (
              <p className="text-[11px] text-neutral-400 mt-1.5">
                Geo-fence radius: {conference.venueGeofenceRadius}m &middot; Check-in requires GPS within this range
              </p>
            )}
          </div>
        )}

        <div className="space-y-8">
          {sections.map((section) => (
            <div key={section.title}>
              <div className="flex items-baseline gap-2 mb-3">
                <h2 className="text-sm font-semibold text-neutral-700 dark:text-neutral-300">{section.title}</h2>
                <p className="text-xs text-neutral-400">{section.subtitle}</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {section.links.map((item) => (
                  <Link key={item.l} href={item.h}
                    className={`rounded-xl border-l-4 ${section.accent} bg-white p-5 hover:shadow-sm hover:border-neutral-300 transition-all dark:bg-neutral-900 dark:hover:border-neutral-600`}>
                    <h3 className="font-semibold text-neutral-900 dark:text-white text-sm">{item.l}</h3>
                    <p className="mt-1 text-xs text-neutral-500">{item.d}</p>
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  )
}
