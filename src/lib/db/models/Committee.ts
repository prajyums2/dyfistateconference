import mongoose, { Schema, Document } from "mongoose"

export type CommitteeLevel = "central" | "state" | "district" | "block" | "mekhala"

export interface ICommittee extends Document {
  name: string
  level: CommitteeLevel
  parent: mongoose.Types.ObjectId | null
  children: mongoose.Types.ObjectId[]
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

const CommitteeSchema = new Schema<ICommittee>(
  {
    name: { type: String, required: true, trim: true },
    level: {
      type: String,
      enum: ["central", "state", "district", "block", "mekhala"],
      required: true,
    },
    parent: { type: Schema.Types.ObjectId, ref: "Committee", default: null },
    children: [{ type: Schema.Types.ObjectId, ref: "Committee" }],
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
)

CommitteeSchema.index({ level: 1, parent: 1 })

export const Committee =
  mongoose.models.Committee ?? mongoose.model<ICommittee>("Committee", CommitteeSchema)
