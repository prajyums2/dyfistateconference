import { NextResponse } from "next/server"
import bcrypt from "bcryptjs"
import { connectDB } from "@/lib/db/mongoose"
import { User } from "@/lib/db/models/User"

export async function GET() {
  try {
    await connectDB()
    
    const email = "admin@dyfi.org"
    const password = "password123" // The password you will use to log in
    
    // Check if user already exists
    const existingUser = await User.findOne({ email })
    
    if (existingUser) {
      // If the user exists but you couldn't log in, let's force-update their password to a valid hash
      const hashedPassword = await bcrypt.hash(password, 10)
      existingUser.password = hashedPassword
      await existingUser.save()
      
      return NextResponse.json({ 
        message: "Admin user existed, but password was updated.",
        email: email,
        newPassword: password
      })
    }

    // If user doesn't exist, create a brand new one
    const hashedPassword = await bcrypt.hash(password, 10)
    
    await User.create({
      name: "System Admin",
      email: email,
      password: hashedPassword,
      role: "admin", // Ensure this matches a valid UserRole in your schema
    })

    return NextResponse.json({ 
      message: "Admin user created successfully!",
      email: email,
      password: password
    })
    
  } catch (error) {
    console.error("Seeding error:", error)
    return NextResponse.json({ error: String(error) }, { status: 500 })
  }
}
