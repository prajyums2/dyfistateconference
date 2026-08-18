import mongoose, { Schema, Document } from "mongoose"

export interface IRegistration extends Document {
  conference: mongoose.Types.ObjectId
  delegate: mongoose.Types.ObjectId
  committee: mongoose.Types.ObjectId
  status: "pending" | "approved" | "checked_in"
  qrCode: string
  delegateCode?: string
  checkedInAt?: Date
  createdAt: Date
  updatedAt: Date
}

const RegistrationSchema = new Schema<IRegistration>(
  {
    conference: { type: Schema.Types.ObjectId, ref: "Conference", required: true },
    delegate: { type: Schema.Types.ObjectId, ref: "User", required: true },
    committee: { type: Schema.Types.ObjectId, ref: "Committee", required: true },
    status: {
      type: String,
      enum: ["pending", "approved", "checked_in"],
      default: "pending",
    },
    qrCode: { type: String },
    delegateCode: { type: String },
    checkedInAt: { type: Date },
  },
  { timestamps: true }
)

RegistrationSchema.index({ conference: 1, delegate: 1 }, { unique: true })
RegistrationSchema.index({ conference: 1, status: 1 })

export const Registration =
  mongoose.models.Registration ?? mongoose.model<IRegistration>("Registration", RegistrationSchema)
