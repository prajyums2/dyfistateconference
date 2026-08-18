import mongoose, { Schema, Document } from "mongoose"

export interface IAgendaItem extends Document {
  conference: mongoose.Types.ObjectId
  type: "introduction" | "report_to_delegates" | "committee_report" | "discussion" | "prameyam_slot" | "committee_proposal" | "break" | "closing" | "custom"
  title: string
  description: string
  startTime: Date
  endTime: Date
  actualStartTime?: Date
  actualEndTime?: Date
  speaker?: string
  location?: string
  day: number
  track?: string
  order: number
  isActive: boolean
}

const AgendaItemSchema = new Schema<IAgendaItem>(
  {
    conference: { type: Schema.Types.ObjectId, ref: "Conference", required: true },
    type: {
      type: String,
      enum: ["introduction", "report_to_delegates", "committee_report", "discussion", "prameyam_slot", "committee_proposal", "break", "closing", "custom"],
      required: true,
    },
    title: { type: String, required: true },
    description: { type: String, default: "" },
    startTime: { type: Date, required: true },
    endTime: { type: Date, required: true },
    actualStartTime: { type: Date },
    actualEndTime: { type: Date },
    speaker: { type: String },
    location: { type: String },
    day: { type: Number, required: true, default: 1 },
    track: { type: String },
    order: { type: Number, required: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
)

AgendaItemSchema.index({ conference: 1, day: 1, order: 1 })

export const AgendaItem = mongoose.models.AgendaItem ?? mongoose.model<IAgendaItem>("AgendaItem", AgendaItemSchema)
