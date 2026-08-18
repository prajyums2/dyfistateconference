import mongoose from "mongoose"
import bcrypt from "bcryptjs"

const MONGODB_URI = process.env.MONGODB_URI || "mongodb://localhost:27017/dyfi-conference"

async function seed() {
  console.log("Connecting to MongoDB...")
  await mongoose.connect(MONGODB_URI)
  const db = mongoose.connection.db!
  console.log("Connected.")

  // ─── Users ──────────────────────────────────────────
  const users = db.collection("users")
  const existingUser = await users.findOne({})
  if (!existingUser) {
    const hashedPassword = await bcrypt.hash("admin123", 12)
    await users.insertOne({
      email: "admin@dyfi.org",
      password: hashedPassword,
      name: "Super Admin",
      role: "super_admin",
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    console.log("Super admin created: admin@dyfi.org / admin123")

    const delegatePassword = await bcrypt.hash("delegate123", 12)
    await users.insertOne({
      email: "delegate@dyfi.org",
      password: delegatePassword,
      name: "Test Delegate",
      role: "delegate",
      organization: "Ernakulam District Committee",
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    console.log("Delegate created: delegate@dyfi.org / delegate123")
  } else {
    console.log("Users already exist, skipping user seed.")
  }

  // ─── Committees ─────────────────────────────────────
  const committees = db.collection("committees")
  const existingCommittee = await committees.findOne({})
  if (!existingCommittee) {
    const central = await committees.insertOne({
      name: "DYFI Central Committee",
      level: "central",
      parent: null,
      children: [],
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    const centralId = central.insertedId

    const stateData = [
      "Kerala", "Tamil Nadu", "Karnataka", "Andhra Pradesh",
      "Telangana", "Maharashtra", "West Bengal", "Delhi",
    ]
    const stateIds: mongoose.Types.ObjectId[] = []

    for (const state of stateData) {
      const s = await committees.insertOne({
        name: `${state} State Committee`,
        level: "state",
        parent: centralId,
        children: [],
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      stateIds.push(s.insertedId)
    }
    await committees.updateOne({ _id: centralId }, { $set: { children: stateIds } })
    console.log(`Created ${stateData.length} state committees under Central`)

    // Districts under Kerala
    const keralaId = stateIds[0]
    const keralaDistricts = [
      "Thiruvananthapuram", "Kollam", "Pathanamthitta", "Alappuzha",
      "Kottayam", "Idukki", "Ernakulam", "Thrissur",
      "Palakkad", "Malappuram", "Kozhikode", "Wayanad",
      "Kannur", "Kasaragod",
    ]
    const districtIds: mongoose.Types.ObjectId[] = []

    for (const dist of keralaDistricts) {
      const d = await committees.insertOne({
        name: `${dist} District Committee`,
        level: "district",
        parent: keralaId,
        children: [],
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      districtIds.push(d.insertedId)
    }
    await committees.updateOne({ _id: keralaId }, { $set: { children: districtIds } })
    console.log(`Created ${keralaDistricts.length} district committees under Kerala`)

    // Blocks under Ernakulam
    const ernakulamId = districtIds[6] // Ernakulam is index 6
    const ernakulamBlocks = [
      "Aluva", "Kunnathunad", "Kanayannur", "Palluruthy",
      "Kochi", "Paravur", "Angamaly", "Muvattupuzha",
      "Kothamangalam", "North Paravur",
    ]
    const blockIds: mongoose.Types.ObjectId[] = []

    for (const block of ernakulamBlocks) {
      const b = await committees.insertOne({
        name: `${block} Block Committee`,
        level: "block",
        parent: ernakulamId,
        children: [],
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      blockIds.push(b.insertedId)
    }
    await committees.updateOne({ _id: ernakulamId }, { $set: { children: blockIds } })
    console.log(`Created ${ernakulamBlocks.length} block committees under Ernakulam`)
  } else {
    console.log("Committees already exist, skipping committee seed.")
  }

  await mongoose.disconnect()
  console.log("Seed complete.")
}

seed().catch(console.error)
