import mongoose, { Schema, Document } from "mongoose"

export type CommitteeType = "presidium" | "upper" | "credential" | "prameyam" | "minutes"

export interface IConferenceCommitteeMember {
  delegate: mongoose.Types.ObjectId
  role: string
}

export interface IConferenceCommittee extends Document {
  conference: mongoose.Types.ObjectId
  type: CommitteeType
  name: string
  members: IConferenceCommitteeMember[]
  formedAt?: Date
  dissolvedAt?: Date
  loginEmail?: string
  loginPasswordHash?: string
  loginEnabled?: boolean
  createdAt: Date
  updatedAt: Date
}

const ConferenceCommitteeMemberSchema = new Schema<IConferenceCommitteeMember>(
  {
    delegate: { type: Schema.Types.ObjectId, ref: "User", required: true },
    role: { type: String, default: "member" },
  },
  { _id: false }
)

const ConferenceCommitteeSchema = new Schema<IConferenceCommittee>(
  {
    conference: { type: Schema.Types.ObjectId, ref: "Conference", required: true },
    type: {
      type: String,
      enum: ["presidium", "upper", "credential", "prameyam", "minutes"],
      required: true,
    },
    name: { type: String, required: true },
    members: [ConferenceCommitteeMemberSchema],
    formedAt: { type: Date },
    dissolvedAt: { type: Date },
    loginEmail: { type: String, lowercase: true, trim: true },
    loginPasswordHash: { type: String },
    loginEnabled: { type: Boolean, default: false },
  },
  { timestamps: true }
)

ConferenceCommitteeSchema.index({ conference: 1, type: 1 }, { unique: true })

export const ConferenceCommittee =
  mongoose.models.ConferenceCommittee ??
  mongoose.model<IConferenceCommittee>("ConferenceCommittee", ConferenceCommitteeSchema)
