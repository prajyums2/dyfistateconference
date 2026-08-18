import mongoose, { Schema, Document } from "mongoose"

export interface IDelegationMember {
  name: string
  phone: string
  isCheckedIn: boolean
  checkedInAt?: Date
  checkedInPhone?: string
  digitalSignature?: string
  digitalSignTimestamp?: Date
}

export interface IDelegation extends Document {
  conference: mongoose.Types.ObjectId
  committee: mongoose.Types.ObjectId
  name: string
  quota: number
  members: IDelegationMember[]
  checkInToken: string
  checkInTokenExpiresAt?: Date
  checkInTokenVersion: number
  checkedInBy?: string
  checkedInAt?: Date
  createdAt: Date
  updatedAt: Date
}

const DelegationMemberSchema = new Schema<IDelegationMember>(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, default: "" },
    isCheckedIn: { type: Boolean, default: false },
    checkedInAt: { type: Date },
    checkedInPhone: { type: String },
    digitalSignature: { type: String },
    digitalSignTimestamp: { type: Date },
  },
  { _id: true }
)

const DelegationSchema = new Schema<IDelegation>(
  {
    conference: { type: Schema.Types.ObjectId, ref: "Conference", required: true },
    committee: { type: Schema.Types.ObjectId, ref: "Committee", required: true },
    name: { type: String, required: true, trim: true },
    quota: { type: Number, required: true, min: 1, default: 10 },
    members: [DelegationMemberSchema],
    checkInToken: { type: String, default: "" },
    checkInTokenExpiresAt: { type: Date },
    checkInTokenVersion: { type: Number, default: 1 },
    checkedInBy: { type: String },
    checkedInAt: { type: Date },
  },
  { timestamps: true }
)

DelegationSchema.index({ conference: 1, committee: 1 })
DelegationSchema.index({ conference: 1, checkInToken: 1 }, { sparse: true })

export const Delegation =
  mongoose.models.Delegation ?? mongoose.model<IDelegation>("Delegation", DelegationSchema)
