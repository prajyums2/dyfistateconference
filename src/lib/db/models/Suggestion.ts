import mongoose, { Schema, Document } from "mongoose"

export interface ISuggestion extends Document {
  motion: mongoose.Types.ObjectId
  conference: mongoose.Types.ObjectId
  submittedBy: mongoose.Types.ObjectId
  encryptedContent: string
  status: "private" | "approved" | "rejected"
  publicContent?: string
  approvedAt?: Date
  createdAt: Date
}

const SuggestionSchema = new Schema<ISuggestion>(
  {
    motion: { type: Schema.Types.ObjectId, ref: "Motion", required: true },
    conference: { type: Schema.Types.ObjectId, ref: "Conference", required: true },
    submittedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    encryptedContent: { type: String, required: true },
    status: { type: String, enum: ["private", "approved", "rejected"], default: "private" },
    publicContent: { type: String },
    approvedAt: { type: Date },
  },
  { timestamps: true }
)

SuggestionSchema.index({ motion: 1, status: 1 })

export const Suggestion = mongoose.models.Suggestion ?? mongoose.model<ISuggestion>("Suggestion", SuggestionSchema)
