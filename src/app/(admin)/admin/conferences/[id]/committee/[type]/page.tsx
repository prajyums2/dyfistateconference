import Link from "next/link"
import { redirect, notFound } from "next/navigation"
import { auth } from "@/lib/auth/auth"
import { connectDB } from "@/lib/db/mongoose"
import { Conference } from "@/lib/db/models/Conference"
import { conferenceSections } from "@/lib/conference-sections"
import { getConferenceAccess } from "@/lib/api-helpers"

export const dynamic = "force-dynamic"

export default async function CommitteeDashboardPage({
  params,
}: {
  params: Promise<{ id: string; type: string }>
}) {
  const { id, type } = await params
  const session = await auth()
  if (!session) redirect("/login")

  await connectDB()
  const conference = await Conference.findById(id).select("title").lean()
  if (!conference) notFound()

  const { isSuperAdmin, isConferenceAdmin, committeeTypes } = await getConferenceAccess(
    session.user.id,
    id
  )

  // Only committee members of this type (or admins) may open its dashboard.
  if (!isSuperAdmin && !isConferenceAdmin && !committeeTypes.includes(type as any)) {
    redirect("/admin")
  }

  const section = conferenceSections(id).find((s) => s.type === type)
  if (!section) notFound()

  return (
    <div className="flex-1 flex flex-col">
      <header className="border-b bg-white dark:bg-neutral-950">
        <div className="flex h-14 items-center gap-3 px-6">
          <Link href="/admin" className="text-sm text-neutral-500">Conferences</Link>
          <span className="text-neutral-300 dark:text-neutral-600">/</span>
          <Link href={`/admin/conferences/${id}`} className="text-sm text-neutral-500">{conference.title}</Link>
          <span className="text-neutral-300 dark:text-neutral-600">/</span>
          <span className="text-sm font-medium text-neutral-900 dark:text-white">{section.title}</span>
        </div>
      </header>

      <main className="flex-1 p-6">
        <div className="mb-6">
          <div className={`inline-flex items-center gap-2 rounded-full border ${section.accent} px-3 py-1`}>
            <span className={`h-2 w-2 rounded-full ${section.accent.split(" ")[0].replace("border-", "bg-")}`} />
            <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">{section.title} Dashboard</span>
          </div>
          <h1 className="mt-3 text-2xl font-bold text-neutral-900 dark:text-white">{section.title}</h1>
          <p className="mt-1 text-sm text-neutral-500">{section.subtitle}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {section.links.map((item) => (
            <Link
              key={item.h}
              href={item.h}
              className={`rounded-xl border-l-4 ${section.accent} bg-white p-5 hover:shadow-sm hover:border-neutral-300 transition-all dark:bg-neutral-900 dark:hover:border-neutral-600`}
            >
              <h3 className="font-semibold text-neutral-900 dark:text-white text-sm">{item.l}</h3>
              <p className="mt-1 text-xs text-neutral-500">{item.d}</p>
            </Link>
          ))}
        </div>
      </main>
    </div>
  )
}