import mongoose, { Schema, Document } from "mongoose"

export interface IAuditLog extends Document {
  user: mongoose.Types.ObjectId
  action: string
  resource: string
  resourceId?: string
  details?: string
  ip?: string
  timestamp: Date
}

const AuditLogSchema = new Schema<IAuditLog>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    action: { type: String, required: true },
    resource: { type: String, required: true },
    resourceId: { type: String },
    details: { type: String },
    ip: { type: String },
    timestamp: { type: Date, default: Date.now },
  },
  { timestamps: false }
)

AuditLogSchema.index({ user: 1, timestamp: -1 })
AuditLogSchema.index({ resource: 1, resourceId: 1 })
AuditLogSchema.index({ timestamp: -1 })

export const AuditLog = mongoose.models.AuditLog ?? mongoose.model<IAuditLog>("AuditLog", AuditLogSchema)
