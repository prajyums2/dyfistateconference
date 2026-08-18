import mongoose, { Schema, Document } from "mongoose"

export type AmendmentStatus = "pending" | "accepted" | "rejected"

export interface IAmendment extends Document {
  conference: mongoose.Types.ObjectId
  motion: mongoose.Types.ObjectId
  proposedBy: mongoose.Types.ObjectId
  proposedByName: string
  paragraphRef?: string
  text: string
  status: AmendmentStatus
  presidiumNote?: string
  resolvedAt?: Date
  createdAt: Date
  updatedAt: Date
}

const AmendmentSchema = new Schema<IAmendment>(
  {
    conference: { type: Schema.Types.ObjectId, ref: "Conference", required: true },
    motion: { type: Schema.Types.ObjectId, ref: "Motion", required: true },
    proposedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    proposedByName: { type: String, required: true },
    paragraphRef: { type: String },
    text: { type: String, required: true },
    status: {
      type: String,
      enum: ["pending", "accepted", "rejected"],
      default: "pending",
    },
    presidiumNote: { type: String },
    resolvedAt: { type: Date },
  },
  { timestamps: true }
)

AmendmentSchema.index({ conference: 1, motion: 1 })
AmendmentSchema.index({ motion: 1, status: 1 })

export const Amendment =
  mongoose.models.Amendment ?? mongoose.model<IAmendment>("Amendment", AmendmentSchema)
