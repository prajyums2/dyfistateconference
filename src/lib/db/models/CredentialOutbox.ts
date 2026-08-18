import mongoose, { Schema, Document } from "mongoose"

export interface ICredentialOutbox extends Document {
  conference: mongoose.Types.ObjectId
  delegate: mongoose.Types.ObjectId
  email: string
  name: string
  committeeName: string
  password: string
  status: "queued" | "sent"
  generatedAt: Date
  sentAt?: Date
  createdAt: Date
  updatedAt: Date
}

const CredentialOutboxSchema = new Schema<ICredentialOutbox>(
  {
    conference: { type: Schema.Types.ObjectId, ref: "Conference", required: true },
    delegate: { type: Schema.Types.ObjectId, ref: "User", required: true },
    email: { type: String, required: true },
    name: { type: String, required: true },
    committeeName: { type: String, default: "" },
    password: { type: String, required: true },
    status: { type: String, enum: ["queued", "sent"], default: "queued" },
    generatedAt: { type: Date, default: Date.now },
    sentAt: { type: Date },
  },
  { timestamps: true }
)

CredentialOutboxSchema.index({ conference: 1, delegate: 1 }, { unique: true })
CredentialOutboxSchema.index({ conference: 1, status: 1 })

export const CredentialOutbox =
  mongoose.models.CredentialOutbox ??
  mongoose.model<ICredentialOutbox>("CredentialOutbox", CredentialOutboxSchema)