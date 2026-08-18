import { connectDB } from "@/lib/db/mongoose"
import { AuditLog } from "@/lib/db/models/AuditLog"

interface AuditInput {
  userId: string
  action: string
  resource: string
  resourceId?: string
  details?: string
  ip?: string
}

export async function logAudit(input: AuditInput) {
  try {
    await connectDB()
    await AuditLog.create({
      user: input.userId,
      action: input.action,
      resource: input.resource,
      resourceId: input.resourceId,
      details: input.details,
      ip: input.ip || "system",
      timestamp: new Date(),
    })
  } catch (err) {
    console.error("Audit log failed:", err)
  }
}
