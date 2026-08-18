import { connectDB } from "@/lib/db/mongoose"
import { Registration } from "@/lib/db/models/Registration"
import { RegistrationRequest } from "@/lib/db/models/RegistrationRequest"

// Fixed 3-letter code per district committee / district name.
// Used to build stable delegate codes like DYTCR001 (Thrissur) or DYEKM001 (Ernakulam).
const DISTRICT_CODES: Record<string, string> = {
  "Thiruvananthapuram": "TVM",
  "Thiruvananthapuram District Committee": "TVM",
  "Kollam": "KLM",
  "Kollam District Committee": "KLM",
  "Pathanamthitta": "PTA",
  "Pathanamthitta District Committee": "PTA",
  "Alappuzha": "ALP",
  "Alappuzha District Committee": "ALP",
  "Kottayam": "KTM",
  "Kottayam District Committee": "KTM",
  "Idukki": "IDK",
  "Idukki District Committee": "IDK",
  "Ernakulam": "EKM",
  "Ernakulam District Committee": "EKM",
  "Thrissur": "TCR",
  "Thrissur District Committee": "TCR",
  "Palakkad": "PKD",
  "Palakkad District Committee": "PKD",
  "Malappuram": "MPM",
  "Malappuram District Committee": "MPM",
  "Kozhikode": "CLT",
  "Kozhikode District Committee": "CLT",
  "Wayanad": "WYD",
  "Wayanad District Committee": "WYD",
  "Kannur": "KNR",
  "Kannur District Committee": "KNR",
  "Kasaragod": "KSD",
  "Kasaragod District Committee": "KSD",
}

export function districtCodeFor(name?: string | null): string {
  if (!name) return "GEN"
  const exact = DISTRICT_CODES[name.trim()]
  if (exact) return exact
  // Fallback: match on district name prefix
  for (const [key, code] of Object.entries(DISTRICT_CODES)) {
    if (name.trim().startsWith(key.split(" District")[0])) return code
  }
  return "GEN"
}

export function generatePassword(len = 8) {
  const chars = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789"
  let out = ""
  for (let i = 0; i < len; i++) out += chars[Math.floor(Math.random() * chars.length)]
  return out
}

// Builds the next sequential delegate code for a committee within a conference,
// e.g. DYTCR001, DYTCR002 …
export async function nextDelegateCode(conferenceId: string, committeeName?: string | null): Promise<string> {
  await connectDB()
  const prefix = "DY" + districtCodeFor(committeeName)
  const issued = await Registration.countDocuments({
    conference: conferenceId,
    qrCode: { $exists: true },
    delegateCode: { $regex: `^${prefix}` },
  })
  const approvedRequests = await RegistrationRequest.countDocuments({
    conference: conferenceId,
    status: "approved",
    delegateCode: { $regex: `^${prefix}` },
  })
  const seq = issued + approvedRequests + 1
  return `${prefix}${String(seq).padStart(3, "0")}`
}