import mongoose, { Schema, Document } from "mongoose"

export interface ISpeech extends Document {
  conference: mongoose.Types.ObjectId
  delegation: mongoose.Types.ObjectId
  delegate: mongoose.Types.ObjectId
  delegateName: string
  delegationName: string
  topic: "state_report" | "upper_report" | "general"
  duration: number
  order: number
  spokenAt?: Date
  createdAt: Date
  updatedAt: Date
}

const SpeechSchema = new Schema<ISpeech>(
  {
    conference: { type: Schema.Types.ObjectId, ref: "Conference", required: true },
    delegation: { type: Schema.Types.ObjectId, ref: "Delegation", required: true },
    delegate: { type: Schema.Types.ObjectId, ref: "User", required: true },
    delegateName: { type: String, required: true },
    delegationName: { type: String, required: true },
    topic: {
      type: String,
      enum: ["state_report", "upper_report", "general"],
      default: "general",
    },
    duration: { type: Number, default: 3 },
    order: { type: Number, default: 0 },
    spokenAt: { type: Date },
  },
  { timestamps: true }
)

SpeechSchema.index({ conference: 1, order: 1 })

export const Speech =
  mongoose.models.Speech ?? mongoose.model<ISpeech>("Speech", SpeechSchema)
