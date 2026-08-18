import mongoose from "mongoose"
import bcrypt from "bcryptjs"

async function main() {
  await mongoose.connect("mongodb://localhost:27017/dyfi-conference")
  const db = mongoose.connection.db!

  const cols = (await db.listCollections().toArray()).map((c) => c.name)
  console.log("Collections:", cols.join(", "))

  const conf = await db.collection("conferences").findOne({})
  console.log("\nConferences:", conf ? `${conf.title} (${conf._id}) stage=${conf.currentStage}` : "NONE")

  const users = await db.collection("users").find({ role: "delegate" }).limit(3).toArray()
  console.log("\nDelegate users sample:")
  for (const u of users) {
    console.log(`  ${u.email} | pw=${u.password}`)
  }

  const totalDelegates = await db.collection("users").countDocuments({ role: "delegate" })
  console.log("Total delegate users:", totalDelegates)

  const del = await db.collection("users").findOne({ email: "delegate.tvm.1@dyfi.org" })
  if (del) {
    const ok = await bcrypt.compare("dyfi@123", del.password)
    console.log(`\nLogin check delegate.tvm.1@dyfi.org / dyfi@123 => ${ok ? "WORKS" : "FAILS"}`)
  } else {
    console.log("\ndelegate.tvm.1@dyfi.org NOT FOUND")
  }

  const outbox = await db.collection("credentialoutboxes").countDocuments({})
  console.log("Credential outbox entries:", outbox)

  const reg = await db.collection("registrations").countDocuments({})
  console.log("Registrations:", reg)
  await mongoose.disconnect()
}

main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1) })
