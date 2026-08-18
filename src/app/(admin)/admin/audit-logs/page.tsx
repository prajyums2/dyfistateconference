import { redirect } from "next/navigation"
import { auth } from "@/lib/auth/auth"
import { connectDB } from "@/lib/db/mongoose"
import { AuditLog } from "@/lib/db/models/AuditLog"
import Link from "next/link"

export default async function AuditLogsPage() {
  const session = await auth()
  if (!session || session.user.role !== "super_admin") redirect("/admin")

  await connectDB()
  const logs = await AuditLog.find({})
    .populate("user", "name email")
    .sort({ timestamp: -1 })
    .limit(200)
    .lean()

  const actionColors: Record<string, string> = {
    conference_created: "bg-blue-100 text-blue-700",
    delegation_created: "bg-purple-100 text-purple-700",
    delegates_bulk_imported: "bg-indigo-100 text-indigo-700",
    delegate_checkin: "bg-green-100 text-green-700",
    committee_formed: "bg-amber-100 text-amber-700",
    motion_created: "bg-rose-100 text-rose-700",
    poll_created: "bg-cyan-100 text-cyan-700",
  }

  return (
    <div className="flex-1 flex flex-col">
      <header className="border-b bg-white dark:bg-neutral-950">
        <div className="flex h-14 items-center gap-3 px-6">
          <Link href="/admin" className="text-sm text-neutral-500">Admin</Link>
          <span className="text-neutral-300">/</span>
          <span className="text-sm font-medium text-neutral-900 dark:text-white">Audit Log</span>
        </div>
      </header>

      <main className="flex-1 p-6">
        <div className="mb-6">
          <h1 className="text-lg font-semibold text-neutral-900 dark:text-white">Audit Log</h1>
          <p className="text-sm text-neutral-500">All system actions captured in real-time</p>
        </div>

        <div className="rounded-xl border bg-white dark:bg-neutral-900 dark:border-neutral-700 overflow-hidden">
          {logs.length === 0 ? (
            <div className="p-8 text-center text-sm text-neutral-500">No audit logs yet.</div>
          ) : (
            <div className="divide-y dark:divide-neutral-800">
              {logs.map((log: any) => (
                <div key={log._id.toString()} className="px-4 py-3 flex items-start gap-3">
                  <div className="w-2 h-2 rounded-full bg-neutral-300 mt-2 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className={`text-[10px] rounded-full px-1.5 py-0.5 font-medium ${actionColors[log.action] || "bg-neutral-100 text-neutral-600"}`}>
                        {log.action.replace(/_/g, " ")}
                      </span>
                      <span className="text-xs text-neutral-500">{log.user?.name || "System"}</span>
                      {log.details && <span className="text-xs text-neutral-400 truncate">— {log.details}</span>}
                    </div>
                    <p className="text-xs text-neutral-400 mt-0.5">
                      {new Date(log.timestamp).toLocaleString("en-IN")}
                      {log.ip && ` • ${log.ip}`}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
