import mongoose, { Schema, Document } from "mongoose"

export type UserRole = "super_admin" | "admin" | "delegate" | "committee"

export interface IUser extends Document {
  email: string
  password: string
  name: string
  role: UserRole
  organization?: string
  designation?: string
  phone?: string
  delegateCode?: string
  delegationId?: mongoose.Types.ObjectId
  digitalIdToken?: string
  digitalSignature?: string
  digitalSignTimestamp?: Date
  createdAt: Date
  updatedAt: Date
}

const UserSchema = new Schema<IUser>(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    name: { type: String, required: true, trim: true },
    role: { type: String, enum: ["super_admin", "admin", "delegate"], default: "delegate" },
    organization: { type: String, trim: true },
    designation: { type: String, trim: true },
    phone: { type: String, trim: true },
    delegateCode: { type: String },
    delegationId: { type: Schema.Types.ObjectId, ref: "Delegation" },
    digitalIdToken: { type: String, unique: true, sparse: true },
    digitalSignature: { type: String },
    digitalSignTimestamp: { type: Date },
  },
  { timestamps: true }
)

export const User = mongoose.models.User ?? mongoose.model<IUser>("User", UserSchema)
