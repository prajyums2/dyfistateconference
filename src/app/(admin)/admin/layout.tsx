import { auth } from "@/lib/auth/auth"
import { redirect } from "next/navigation"
import AdminSidebar from "@/components/admin/admin-sidebar"
import DelegateGate from "@/components/admin/delegate-gate"

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth()

  if (!session) redirect("/login")

  const isSuperAdmin = session.user.role === "super_admin"
  const isAdmin = session.user.role === "admin" || isSuperAdmin
  const isDelegate = session.user.role === "delegate"

  return (
    <div className="flex h-screen overflow-hidden">
      <AdminSidebar
        sessionUser={{ name: session.user.name, email: session.user.email, role: session.user.role }}
        isSuperAdmin={isSuperAdmin}
      />
      <div className="flex-1 flex flex-col overflow-auto bg-neutral-50 dark:bg-neutral-900">
        {isDelegate && <DelegateGate />}
        {children}
      </div>
    </div>
  )
}
