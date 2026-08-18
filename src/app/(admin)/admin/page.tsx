import { redirect } from "next/navigation"
import { auth } from "@/lib/auth/auth"
import { connectDB } from "@/lib/db/mongoose"
import { Conference } from "@/lib/db/models/Conference"
import Link from "next/link"

export default async function AdminDashboardPage() {
  const session = await auth()
  if (!session) redirect("/login")
  if (session.user.role !== "super_admin" && session.user.role !== "admin") redirect("/dashboard")

  await connectDB()

  let conferences
  if (session.user.role === "super_admin") {
    conferences = await Conference.find({}).sort({ createdAt: -1 }).lean()
  } else {
    conferences = await Conference.find({ admins: session.user.id }).sort({ createdAt: -1 }).lean()
  }

  const statusColors: Record<string, string> = {
    draft: "bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300",
    upcoming: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
    live: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
    completed: "bg-neutral-100 text-neutral-500 dark:bg-neutral-800 dark:text-neutral-400",
  }

  return (
    <div className="flex-1 flex flex-col">
      <header className="border-b bg-white dark:bg-neutral-950">
        <div className="flex h-14 items-center justify-between px-6">
          <div>
            <h1 className="text-lg font-semibold text-neutral-900 dark:text-white">Conferences</h1>
            <p className="text-xs text-neutral-500">
              {session.user.role === "super_admin"
                ? "All conferences on the platform"
                : "Your assigned conferences"}
            </p>
          </div>
          {session.user.role === "super_admin" && (
            <Link
              href="/admin/conferences/new"
              className="inline-flex h-9 items-center justify-center rounded-lg bg-red-600 px-4 text-sm font-medium text-white hover:bg-red-700 transition-colors"
            >
              New Conference
            </Link>
          )}
        </div>
      </header>

      <main className="flex-1 p-6">
        {conferences.length === 0 ? (
          <div className="rounded-xl border-2 border-dashed bg-white dark:bg-neutral-900 p-12 text-center">
            <p className="text-neutral-500 dark:text-neutral-400">No conferences yet.</p>
            {session.user.role === "super_admin" && (
              <Link
                href="/admin/conferences/new"
                className="mt-4 inline-flex h-9 items-center justify-center rounded-lg bg-red-600 px-4 text-sm font-medium text-white hover:bg-red-700 transition-colors"
              >
                Create your first conference
              </Link>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {conferences.map((conf) => (
              <Link
                key={conf._id.toString()}
                href={`/admin/conferences/${conf._id.toString()}`}
                className="block rounded-xl border bg-white p-5 hover:shadow-sm hover:border-neutral-300 transition-all dark:bg-neutral-900 dark:hover:border-neutral-600"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3">
                      <h2 className="font-semibold text-neutral-900 truncate dark:text-white">
                        {conf.title}
                      </h2>
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${statusColors[conf.status] || statusColors.draft}`}
                      >
                        {conf.status}
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-center gap-4 text-sm text-neutral-500">
                      <span>{conf.venue}</span>
                      <span>
                        {new Date(conf.startDate).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </span>
                      <span className="capitalize">{conf.level}</span>
                    </div>
                  </div>
                  <div className="ml-4 flex-shrink-0">
                    <span className="font-mono text-xs text-neutral-400">{conf.accessCode}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
