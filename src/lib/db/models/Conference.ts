import mongoose, { Schema, Document } from "mongoose"

export type ConferenceLevel = "central" | "state" | "district" | "block" | "mekhala"
export type ConferenceStatus = "draft" | "upcoming" | "live" | "completed"

export interface ICredentialFormField {
  label: string
  key: string
  section?: string
  type: "text" | "number" | "tel" | "email" | "select" | "date" | "textarea" | "yesno" | "checkbox"
  required: boolean
  options?: string[]
  placeholder?: string
}

export interface ICommitteeConfig {
  level: string
  committeeIds: mongoose.Types.ObjectId[]
  maxDelegates: number
}

export interface IConference extends Document {
  title: string
  slug: string
  level: ConferenceLevel
  description: string
  venue: string
  venueLatitude?: number
  venueLongitude?: number
  venueGeofenceRadius?: number
  startDate: Date
  endDate: Date
  logo?: string
  banner?: string
  status: ConferenceStatus
  accessCode: string
  createdBy: mongoose.Types.ObjectId
  admins: mongoose.Types.ObjectId[]
  committeeConfigs: ICommitteeConfig[]
  credentialFormFields: ICredentialFormField[]
  currentStage: string
  publicDiscussionSettings: {
    speechTimeLimit: number
    speechesPerDelegation: number
  }
  settings: {
    allowPublicRegistration: boolean
    requireAccessCode: boolean
  }
  createdAt: Date
  updatedAt: Date
}

const CommitteeConfigSchema = new Schema<ICommitteeConfig>(
  {
    level: { type: String, required: true },
    committeeIds: [{ type: Schema.Types.ObjectId, ref: "Committee" }],
    maxDelegates: { type: Number, required: true, min: 1 },
  },
  { _id: false }
)

const ConferenceSchema = new Schema<IConference>(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    level: {
      type: String,
      enum: ["central", "state", "district", "block", "mekhala"],
      required: true,
    },
    description: { type: String, default: "" },
    venue: { type: String, required: true, trim: true },
    venueLatitude: { type: Number },
    venueLongitude: { type: Number },
    venueGeofenceRadius: { type: Number, default: 500 },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    logo: { type: String },
    banner: { type: String },
    status: {
      type: String,
      enum: ["draft", "upcoming", "live", "completed"],
      default: "draft",
    },
    accessCode: { type: String, required: true },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    admins: [{ type: Schema.Types.ObjectId, ref: "User" }],
    committeeConfigs: [CommitteeConfigSchema],
    currentStage: { type: String, default: "registration" },
    publicDiscussionSettings: {
      type: new Schema(
        {
          speechTimeLimit: { type: Number, default: 3 },
          speechesPerDelegation: { type: Number, default: 1 },
        },
        { _id: false }
      ),
      default: { speechTimeLimit: 3, speechesPerDelegation: 1 },
    },
    credentialFormFields: {
      type: [{
        label: String,
        key: String,
        section: { type: String, default: "General" },
        type: { type: String, enum: ["text", "number", "tel", "email", "select", "date", "textarea", "yesno", "checkbox"] },
        required: { type: Boolean, default: false },
        options: [String],
        placeholder: String,
      }],
      default: [],
    },
    settings: {
      type: new Schema(
        {
          allowPublicRegistration: { type: Boolean, default: false },
          requireAccessCode: { type: Boolean, default: true },
        },
        { _id: false }
      ),
      default: { allowPublicRegistration: false, requireAccessCode: true },
    },
  },
  { timestamps: true }
)

ConferenceSchema.index({ createdBy: 1 })
ConferenceSchema.index({ admins: 1 })

export const Conference =
  mongoose.models.Conference ?? mongoose.model<IConference>("Conference", ConferenceSchema)
