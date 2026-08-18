import { notFound } from "next/navigation"
import { connectDB } from "@/lib/db/mongoose"
import { Committee } from "@/lib/db/models/Committee"
import { getActiveConference } from "@/lib/active-conference"
import RegisterForm from "./register-form"
import Link from "next/link"

export const metadata = { title: "Register — DYFI Conference" }

export default async function RegisterPage() {
  await connectDB()

  // Single-active conference: target whichever conference is currently active.
  const conference = await getActiveConference()

  if (!conference) notFound()

  // One config entry per district committee; gather all of them so the dropdown
  // lists every district committee configured for this conference.
  const districtConfigs = conference.committeeConfigs?.filter((c: any) => c.level === "district") || []
  const allowedIds = districtConfigs.flatMap((c: any) => (c.committeeIds || []).map(String))

  const committees = await Committee.find({
    _id: { $in: allowedIds },
    level: "district",
    isActive: true,
  })
    .sort({ name: 1 })
    .lean()

  return (
    <div className="min-h-screen bg-surface-dim flex flex-col">
      <header className="bg-surface border-b border-outline-variant">
        <div className="mx-auto max-w-3xl px-4 h-14 flex items-center justify-between">
          <Link href="/" className="text-sm font-medium text-on-surface-variant hover:text-primary flex items-center gap-1">
            ← Home
          </Link>
          <span className="text-xs text-on-surface-variant">
            {new Date(conference.startDate).toLocaleDateString("en-IN", { day: "numeric", month: "short" })} –{" "}
            {new Date(conference.endDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
          </span>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-2xl px-4 py-10">
        <div className="text-center mb-8">
          <p className="font-momentum text-xs font-extrabold uppercase tracking-widest text-primary mb-2">Registration</p>
          <h1 className="font-momentum text-2xl font-extrabold text-tertiary">Delegate Registration</h1>
          <p className="mt-2 text-sm text-on-surface-variant">
            {conference.title} &middot; {committees.length} district committees
          </p>
        </div>

        {conference.settings?.allowPublicRegistration ? (
          <RegisterForm
            conferenceId={conference._id.toString()}
            committees={committees.map((c) => ({ _id: c._id.toString(), name: c.name }))}
          />
        ) : (
          <div className="rounded-2xl border border-outline-variant bg-surface shadow-soft p-8 text-center">
            <p className="font-momentum text-base font-extrabold text-tertiary">Registration is currently closed</p>
            <p className="mt-2 text-sm text-on-surface-variant">
              Delegate registration is by invitation only. Please contact your district committee for credentials.
            </p>
          </div>
        )}
      </main>
    </div>
  )
}