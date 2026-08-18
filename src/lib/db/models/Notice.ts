import mongoose, { Schema, Document } from "mongoose"

export interface INotice extends Document {
  conference: mongoose.Types.ObjectId
  title: string
  body: string
  important: boolean
  pinned: boolean
  createdBy: mongoose.Types.ObjectId
  createdAt: Date
  updatedAt: Date
}

const NoticeSchema = new Schema<INotice>(
  {
    conference: { type: Schema.Types.ObjectId, ref: "Conference", required: true },
    title: { type: String, required: true, trim: true },
    body: { type: String, required: true },
    important: { type: Boolean, default: false },
    pinned: { type: Boolean, default: false },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
)

NoticeSchema.index({ conference: 1, createdAt: -1 })
NoticeSchema.index({ conference: 1, pinned: -1, createdAt: -1 })

export const Notice = mongoose.models.Notice ?? mongoose.model<INotice>("Notice", NoticeSchema)