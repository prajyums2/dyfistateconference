import mongoose, { Schema, Document } from "mongoose"

export interface IAmendment {
  _id?: mongoose.Types.ObjectId
  proposedBy: mongoose.Types.ObjectId
  proposedByName: string
  proposedByCommittee?: string
  text: string
  status: "pending" | "accepted" | "rejected"
  resolvedAt?: Date
}

export type MotionStatus =
  | "drafted"
  | "presented"
  | "amending"
  | "passed"
  | "failed"

export interface IMotion extends Document {
  conference: mongoose.Types.ObjectId
  title: string
  description: string
  draftedBy: mongoose.Types.ObjectId
  status: MotionStatus
  amendments: IAmendment[]
  presentedAt?: Date
  resolvedAt?: Date
  resultSummary?: string
  createdAt: Date
  updatedAt: Date
}

const AmendmentSchema = new Schema<IAmendment>(
  {
    proposedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    proposedByName: { type: String, required: true },
    proposedByCommittee: { type: String },
    text: { type: String, required: true },
    status: {
      type: String,
      enum: ["pending", "accepted", "rejected"],
      default: "pending",
    },
    resolvedAt: { type: Date },
  },
  { _id: true }
)

const MotionSchema = new Schema<IMotion>(
  {
    conference: { type: Schema.Types.ObjectId, ref: "Conference", required: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    draftedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    status: {
      type: String,
      enum: ["drafted", "presented", "amending", "passed", "failed"],
      default: "drafted",
    },
    amendments: [AmendmentSchema],
    presentedAt: { type: Date },
    resolvedAt: { type: Date },
    resultSummary: { type: String },
  },
  { timestamps: true }
)

MotionSchema.index({ conference: 1, status: 1 })

export const Motion = mongoose.models.Motion ?? mongoose.model<IMotion>("Motion", MotionSchema)
