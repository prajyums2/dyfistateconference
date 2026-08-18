import { NextResponse } from "next/server"
import { connectDB } from "@/lib/db/mongoose"
import { Committee } from "@/lib/db/models/Committee"
import { requireRole, requireSuperAdmin } from "@/lib/api-helpers"

export async function GET() {
  await connectDB()
  const committees = await Committee.find({}).sort({ level: 1, name: 1 }).lean()
  return NextResponse.json(committees)
}

export async function POST(req: Request) {
  const auth = await requireSuperAdmin()()
  if ("error" in auth) return auth.error

  const body = await req.json()
  await connectDB()

  const { name, level, parent } = body
  if (!name || !level) {
    return NextResponse.json({ error: "Name and level are required" }, { status: 400 })
  }

  const committee = await Committee.create({ name, level, parent: parent || null })

  if (parent) {
    await Committee.findByIdAndUpdate(parent, { $push: { children: committee._id } })
  }

  return NextResponse.json(committee, { status: 201 })
}
