import mongoose, { Schema, Document } from "mongoose"

export type RegistrationRequestStatus = "waiting" | "approved" | "rejected"

export interface IRegistrationRequest extends Document {
  conference: mongoose.Types.ObjectId
  committee: mongoose.Types.ObjectId
  name: string
  email: string
  phone: string
  organization?: string
  designation?: string
  status: RegistrationRequestStatus
  delegate?: mongoose.Types.ObjectId
  delegateCode?: string
  generatedPassword?: string
  approvedBy?: mongoose.Types.ObjectId
  approvedAt?: Date
  rejectedAt?: Date
  ip?: string
  createdAt: Date
  updatedAt: Date
}

const RegistrationRequestSchema = new Schema<IRegistrationRequest>(
  {
    conference: { type: Schema.Types.ObjectId, ref: "Conference", required: true },
    committee: { type: Schema.Types.ObjectId, ref: "Committee", required: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    organization: { type: String, trim: true },
    designation: { type: String, trim: true },
    status: {
      type: String,
      enum: ["waiting", "approved", "rejected"],
      default: "waiting",
    },
    delegate: { type: Schema.Types.ObjectId, ref: "User" },
    delegateCode: { type: String },
    generatedPassword: { type: String },
    approvedBy: { type: Schema.Types.ObjectId, ref: "User" },
    approvedAt: { type: Date },
    rejectedAt: { type: Date },
    ip: { type: String },
  },
  { timestamps: true }
)

// One open request per email per conference (blocks duplicate signups)
RegistrationRequestSchema.index({ conference: 1, email: 1 }, { unique: true })
RegistrationRequestSchema.index({ conference: 1, status: 1 })
RegistrationRequestSchema.index({ conference: 1, committee: 1, status: 1 })

export const RegistrationRequest =
  mongoose.models.RegistrationRequest ??
  mongoose.model<IRegistrationRequest>("RegistrationRequest", RegistrationRequestSchema)