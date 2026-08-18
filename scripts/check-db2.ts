import mongoose from "mongoose"

async function main() {
  await mongoose.connect("mongodb://localhost:27017/dyfi-conference")
  const db = mongoose.connection.db!

  const committees = await db.collection("committees").find({}).toArray()
  console.log(`Committees (${committees.length}):`)
  for (const c of committees) {
    console.log(`  ${c._id} | ${c.name} | ${c.level} | parent=${c.parent || "none"}`)
  }

  const admin = await db.collection("users").findOne({ email: "admin@dyfi.org" })
  console.log("\nAdmin:", admin ? `${admin._id} ${admin.name} ${admin.role}` : "NOT FOUND")

  const confs = await db.collection("conferences").find({}).toArray()
  console.log("\nConferences:")
  for (const c of confs) console.log(`  ${c._id} | ${c.title} | slug=${c.slug} | ${c.status} | ${c.venue}`)

  const stag = await db.collection("agendaitems").find({}).sort({ _id: 1 }).toArray()
  console.log("\nAgenda items:", stag.length)

  await mongoose.disconnect()
}

main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1) })
