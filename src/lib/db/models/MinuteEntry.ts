import mongoose, { Schema, Document } from "mongoose"

export interface IMinuteEntry extends Document {
  conference: mongoose.Types.ObjectId
  recordedBy: mongoose.Types.ObjectId
  stage: string
  content: string
  timestamp: Date
  createdAt: Date
}

const MinuteEntrySchema = new Schema<IMinuteEntry>(
  {
    conference: { type: Schema.Types.ObjectId, ref: "Conference", required: true },
    recordedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    stage: { type: String, required: true },
    content: { type: String, required: true },
    timestamp: { type: Date, default: Date.now },
  },
  { timestamps: true }
)

MinuteEntrySchema.index({ conference: 1, timestamp: -1 })

export const MinuteEntry =
  mongoose.models.MinuteEntry ?? mongoose.model<IMinuteEntry>("MinuteEntry", MinuteEntrySchema)
