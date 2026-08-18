import mongoose from "mongoose"
import { MALAYALAM_CREDENTIAL_FIELDS } from "../src/lib/credential-form-fields"

async function main() {
  await mongoose.connect(process.env.MONGODB_URI || "mongodb://localhost:27017/dyfi-conference")
  const db = mongoose.connection.db!

  const cfgs = await db.collection("conferences").find({}).toArray()
  for (const conf of cfgs) {
    await db.collection("conferences").updateOne(
      { _id: conf._id },
      { $set: { credentialFormFields: MALAYALAM_CREDENTIAL_FIELDS } }
    )
    console.log(`✓ Updated credentialFormFields for: ${conf.title}`)
  }

  await mongoose.disconnect()
  console.log("\nDone.")
}

main().catch((e) => { console.error(e); process.exit(1) })