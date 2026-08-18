import { NextResponse } from "next/server"
import { connectDB } from "@/lib/db/mongoose"
import { AuditLog } from "@/lib/db/models/AuditLog"
import { requireRole } from "@/lib/api-helpers"

export async function GET(req: Request) {
  const auth = await requireRole("super_admin")()
  if ("error" in auth) return auth.error

  const { searchParams } = new URL(req.url)
  const limit = parseInt(searchParams.get("limit") || "50")

  await connectDB()
  const logs = await AuditLog.find({})
    .populate("user", "name email")
    .sort({ timestamp: -1 })
    .limit(limit)
    .lean()

  return NextResponse.json(logs)
}

export async function POST(req: Request) {
  const auth = await requireRole(["super_admin", "admin"])()
  if ("error" in auth) return auth.error

  const { action, resource, resourceId, details } = await req.json()
  await connectDB()

  const log = await AuditLog.create({
    user: auth.session.user.id,
    action, resource, resourceId, details,
    ip: req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "local",
  })

  return NextResponse.json(log, { status: 201 })
}
