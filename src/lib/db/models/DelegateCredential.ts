import mongoose, { Schema, Document } from "mongoose"

export interface IDelegateCredentialField {
  label: string
  key: string
  type: "text" | "select" | "date" | "textarea" | "yesno"
  required: boolean
  options?: string[]
}

export interface IDelegateCredential extends Document {
  conference: mongoose.Types.ObjectId
  delegate: mongoose.Types.ObjectId
  data: Record<string, string>
  submittedAt: Date
}

const DelegateCredentialSchema = new Schema<IDelegateCredential>(
  {
    conference: { type: Schema.Types.ObjectId, ref: "Conference", required: true },
    delegate: { type: Schema.Types.ObjectId, ref: "User", required: true },
    data: { type: Schema.Types.Mixed, default: {} },
    submittedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
)

DelegateCredentialSchema.index({ conference: 1, delegate: 1 }, { unique: true })

export const DelegateCredential =
  mongoose.models.DelegateCredential ?? mongoose.model<IDelegateCredential>("DelegateCredential", DelegateCredentialSchema)
