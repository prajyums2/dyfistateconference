import { auth } from "@/lib/auth/auth"
import { NextResponse } from "next/server"
import { connectDB } from "@/lib/db/mongoose"
import { Conference } from "@/lib/db/models/Conference"

export async function getSession() {
  const session = await auth()
  if (!session) {
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) }
  }
  return { session }
}

export function requireRole(role: string | string[]) {
  return async () => {
    const session = await auth()
    if (!session) {
      return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) }
    }
    const roles = Array.isArray(role) ? role : [role]
    if (!roles.includes(session.user.role)) {
      return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) }
    }
    return { session }
  }
}

// Conference-scoped guard: super_admin can access anything; an admin
// must be explicitly listed in the conference's admins array.
export function requireConferenceAdmin(conferenceId: string) {
  return async () => {
    const session = await auth()
    if (!session) {
      return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) }
    }
    if (session.user.role === "super_admin") return { session }

    if (session.user.role !== "admin") {
      return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) }
    }

    await connectDB()
    const conference = await Conference.findById(conferenceId).select("admins").lean()
    if (!conference) return { error: NextResponse.json({ error: "Not found" }, { status: 404 }) }

    const isConferenceAdmin = conference.admins?.some(
      (a: any) => a._id?.toString() === session.user.id || String(a) === session.user.id
    )
    if (!isConferenceAdmin) {
      return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) }
    }
    return { session }
  }
}

// Super-admin-only guard for global/management endpoints.
export function requireSuperAdmin() {
  return async () => {
    const session = await auth()
    if (!session) {
      return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) }
    }
    if (session.user.role !== "super_admin") {
      return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) }
    }
    return { session }
  }
}

// Conference-scoped guard for a *committee* of a given type.
// super_admin and conference admins may always access. A delegate may access
// only if they are a member of one of the listed committee types for the conference.
export type CommitteeType = "presidium" | "upper" | "credential" | "prameyam" | "minutes" | "registration"

export async function getConferenceAccess(userId: string, conferenceId: string) {
  const session = await auth()
  const isSuperAdmin = session?.user?.role === "super_admin"

  await connectDB()
  const conference = await Conference.findById(conferenceId).select("admins").lean()
  if (!conference) return { isSuperAdmin, isConferenceAdmin: false, committeeTypes: [] as CommitteeType[] }

  const isConferenceAdmin = isSuperAdmin || !!conference.admins?.some(
    (a: any) => a._id?.toString() === userId || String(a) === userId
  )

  let committeeTypes: CommitteeType[] = []

  // Shared committee login: user id is `committee:<committeeId>`. Resolve its type.
  if (userId.startsWith("committee:")) {
    const { ConferenceCommittee } = await import("@/lib/db/models/ConferenceCommittee")
    const committee = await ConferenceCommittee.findById(userId.replace(/^committee:/, ""))
      .select("conference type")
      .lean()
    if (committee && committee.conference.toString() === conferenceId) {
      committeeTypes = [committee.type as CommitteeType]
    }
    return { isSuperAdmin, isConferenceAdmin, committeeTypes }
  }

  if (session?.user?.id === userId || isSuperAdmin || isConferenceAdmin) {
    const { ConferenceCommittee } = await import("@/lib/db/models/ConferenceCommittee")
    const formed = await ConferenceCommittee.find({
      conference: conferenceId,
      dissolvedAt: { $exists: false },
      type: { $in: ["presidium", "upper", "credential", "prameyam", "minutes"] },
    }).lean()
    committeeTypes = formed
      .filter((c: any) => c.members?.some((m: any) => m.delegate.toString() === userId))
      .map((c: any) => c.type as CommitteeType)
  }

  return { isSuperAdmin, isConferenceAdmin, committeeTypes }
}

// Page-level guard used by server pages/layouts.
export function requireConferenceAdminOrCommittee(conferenceId: string, types: CommitteeType[]) {
  return async () => {
    const session = await auth()
    if (!session) {
      return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) }
    }
    if (session.user.role === "super_admin") return { session }

    const { isConferenceAdmin, committeeTypes } = await getConferenceAccess(
      session.user.id,
      conferenceId
    )
    if (isConferenceAdmin || types.some((t) => committeeTypes.includes(t))) return { session }

    return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) }
  }
}
