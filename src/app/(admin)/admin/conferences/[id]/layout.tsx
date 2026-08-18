import { auth } from "@/lib/auth/auth"
import { redirect } from "next/navigation"
import { getConferenceAccess } from "@/lib/api-helpers"

export default async function ConferenceLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const session = await auth()
  if (!session) redirect("/login")

  const { isSuperAdmin, isConferenceAdmin, committeeTypes } = await getConferenceAccess(
    session.user.id,
    id
  )

  if (!isSuperAdmin && !isConferenceAdmin && committeeTypes.length === 0) {
    redirect("/admin")
  }

  return <>{children}</>
}
