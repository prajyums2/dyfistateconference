import mongoose, { Schema, Document } from "mongoose"

export type FloorRequestStatus = "waiting" | "speaking" | "done" | "cancelled"

export interface IFloorRequest extends Document {
  conference: mongoose.Types.ObjectId
  delegate: mongoose.Types.ObjectId
  delegateName: string
  delegationName: string
  topic: string
  status: FloorRequestStatus
  order: number
  speechStartedAt?: Date
  speechEndedAt?: Date
  duration: number
  createdAt: Date
  updatedAt: Date
}

const FloorRequestSchema = new Schema<IFloorRequest>(
  {
    conference: { type: Schema.Types.ObjectId, ref: "Conference", required: true },
    delegate: { type: Schema.Types.ObjectId, ref: "User", required: true },
    delegateName: { type: String, required: true },
    delegationName: { type: String, default: "" },
    topic: { type: String, default: "general" },
    status: {
      type: String,
      enum: ["waiting", "speaking", "done", "cancelled"],
      default: "waiting",
    },
    order: { type: Number, default: 0 },
    speechStartedAt: { type: Date },
    speechEndedAt: { type: Date },
    duration: { type: Number, default: 3 },
  },
  { timestamps: true }
)

FloorRequestSchema.index({ conference: 1, status: 1, order: 1 })

export const FloorRequest =
  mongoose.models.FloorRequest ?? mongoose.model<IFloorRequest>("FloorRequest", FloorRequestSchema)
