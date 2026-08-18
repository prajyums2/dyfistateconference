import { NextResponse } from "next/server"
import { connectDB } from "@/lib/db/mongoose"
import { User } from "@/lib/db/models/User"
import { auth } from "@/lib/auth/auth"
import bcrypt from "bcryptjs"

export async function GET() {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  await connectDB()
  const user = await User.findById(session.user.id).select("-password").lean()
  return NextResponse.json(user)
}

export async function PUT(req: Request) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { name, phone, organization, designation, digitalSignature, currentPassword, newPassword } = await req.json()
  await connectDB()

  const update: Record<string, unknown> = {}
  if (name) update.name = name
  if (phone !== undefined) update.phone = phone
  if (organization !== undefined) update.organization = organization
  if (designation !== undefined) update.designation = designation
  if (digitalSignature !== undefined) {
    update.digitalSignature = digitalSignature || null
    update.digitalSignTimestamp = digitalSignature ? new Date() : null
  }

  if (newPassword) {
    const user = await User.findById(session.user.id)
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 })
    const valid = await bcrypt.compare(currentPassword || "", user.password)
    if (!valid) return NextResponse.json({ error: "Current password is incorrect" }, { status: 400 })
    update.password = await bcrypt.hash(newPassword, 12)
  }

  await User.findByIdAndUpdate(session.user.id, update)
  const updated = await User.findById(session.user.id).select("-password").lean()
  return NextResponse.json(updated)
}
