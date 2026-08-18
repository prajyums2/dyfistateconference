import mongoose, { Schema, Document } from "mongoose"

export interface ICommitteeSlot {
  committees: mongoose.Types.ObjectId[]
  slotStart: Date
  slotEnd: Date
}

export interface IMealSlot extends Document {
  conference: mongoose.Types.ObjectId
  title: string
  startTime: Date
  endTime: Date
  committeeSlots: ICommitteeSlot[]
  createdAt: Date
  updatedAt: Date
}

const CommitteeSlotSchema = new Schema<ICommitteeSlot>(
  {
    committees: [{ type: Schema.Types.ObjectId, ref: "Committee" }],
    slotStart: { type: Date, required: true },
    slotEnd: { type: Date, required: true },
  },
  { _id: false }
)

const MealSlotSchema = new Schema<IMealSlot>(
  {
    conference: { type: Schema.Types.ObjectId, ref: "Conference", required: true },
    title: { type: String, required: true },
    startTime: { type: Date, required: true },
    endTime: { type: Date, required: true },
    committeeSlots: [CommitteeSlotSchema],
  },
  { timestamps: true }
)

MealSlotSchema.index({ conference: 1, startTime: 1 })

export const MealSlot = mongoose.models.MealSlot ?? mongoose.model<IMealSlot>("MealSlot", MealSlotSchema)
