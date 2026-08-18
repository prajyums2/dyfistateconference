import mongoose, { Schema, Document } from "mongoose"

export interface ICertificate extends Document {
  registration: mongoose.Types.ObjectId
  conference: mongoose.Types.ObjectId
  delegate: mongoose.Types.ObjectId
  certificateUrl?: string
  generatedAt?: Date
  createdAt: Date
}

const CertificateSchema = new Schema<ICertificate>(
  {
    registration: { type: Schema.Types.ObjectId, ref: "Registration", required: true },
    conference: { type: Schema.Types.ObjectId, ref: "Conference", required: true },
    delegate: { type: Schema.Types.ObjectId, ref: "User", required: true },
    certificateUrl: { type: String },
    generatedAt: { type: Date },
  },
  { timestamps: true }
)

CertificateSchema.index({ registration: 1 }, { unique: true })

export const Certificate = mongoose.models.Certificate ?? mongoose.model<ICertificate>("Certificate", CertificateSchema)
