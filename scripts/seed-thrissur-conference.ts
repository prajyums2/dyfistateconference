import mongoose from "mongoose"
// tsx doesn't resolve the @/ alias — import relative to the project root.
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { MALAYALAM_CREDENTIAL_FIELDS } = require("../src/lib/credential-form-fields")

const MONGODB_URI = process.env.MONGODB_URI || "mongodb://localhost:27017/dyfi-conference"

const DISTRICTS = [
  { name: "Thiruvananthapuram", slug: "tvm" },
  { name: "Kollam", slug: "klm" },
  { name: "Pathanamthitta", slug: "pta" },
  { name: "Alappuzha", slug: "alp" },
  { name: "Kottayam", slug: "ktm" },
  { name: "Idukki", slug: "idk" },
  { name: "Ernakulam", slug: "ekm" },
  { name: "Thrissur", slug: "tsr" },
  { name: "Palakkad", slug: "pkd" },
  { name: "Malappuram", slug: "mlp" },
  { name: "Kozhikode", slug: "clt" },
  { name: "Wayanad", slug: "wyd" },
  { name: "Kannur", slug: "knr" },
  { name: "Kasaragod", slug: "kgd" },
]

async function seed() {
  console.log("Connecting to MongoDB...")
  await mongoose.connect(MONGODB_URI)
  const db = mongoose.connection.db!
  console.log("Connected.\n")

  // Reuse existing super admin
  const admin = await db.collection("users").findOne({ email: "admin@dyfi.org" })
  if (!admin) throw new Error("Super admin not found. Run the full seed first.")
  const adminId = admin._id
  console.log("✓ Using Super Admin:", admin.email)

  // Reuse existing district committees (Central → Kerala → 14 districts)
  const kerala = await db.collection("committees").findOne({ name: "Kerala State Committee" })
  if (!kerala) throw new Error("Kerala State Committee not found. Run the full seed first.")

  const districtCommitteeIds: mongoose.Types.ObjectId[] = []
  for (const dist of DISTRICTS) {
    const c = await db.collection("committees").findOne({ name: `${dist.name} District Committee` })
    if (!c) throw new Error(`Committee not found for ${dist.name}`)
    districtCommitteeIds.push(c._id)
  }
  console.log(`✓ Reusing ${DISTRICTS.length} district committees\n`)

  // ─── New conference: DYFI 16th State Conference, Thrissur (Aug 19-22, 2026) ──
  const startDate = new Date("2026-08-19T09:00:00+05:30")
  const endDate = new Date("2026-08-22T17:00:00+05:30")

  const existing = await db.collection("conferences").findOne({ slug: "dyfi-16th-kerala-state-conference" })
  if (existing) {
    console.log("Existing DYFI 16th conference found — cleaning up its data for re-seed...")
    const priorRegs = await db.collection("registrations").find({ conference: existing._id }).toArray()
    const priorUserIds = priorRegs.map((r) => r.delegate)
    await db.collection("users").deleteMany({ _id: { $in: priorUserIds } })
    await db.collection("registrations").deleteMany({ conference: existing._id })
    await db.collection("registrationrequests").deleteMany({ conference: existing._id })
    await db.collection("delegations").deleteMany({ conference: existing._id })
    await db.collection("agendaitems").deleteMany({ conference: existing._id })
    await db.collection("conferencecommittees").deleteMany({ conference: existing._id })
    await db.collection("motions").deleteMany({ conference: existing._id })
    await db.collection("delegatecredentials").deleteMany({ conference: existing._id })
    await db.collection("floorrequests").deleteMany({ conference: existing._id })
    await db.collection("speeches").deleteMany({ conference: existing._id })
    await db.collection("minuteentries").deleteMany({ conference: existing._id })
    await db.collection("credentialoutboxes").deleteMany({ conference: existing._id })
    await db.collection("auditlogs").deleteMany({ resourceId: existing._id })
    await db.collection("conferences").deleteOne({ _id: existing._id })
    console.log("✓ Cleanup complete\n")
  }

  const conferenceResult = await db.collection("conferences").insertOne({
    title: "DYFI 16th Kerala State Conference",
    slug: "dyfi-16th-kerala-state-conference",
    level: "state",
    description: "The 16th State Conference of DYFI Kerala. Theme: 'Youth for a Progressive Society'. Delegates from all 14 districts participate, with leadership elections held during the concluding session.",
    venue: "Thekkinkadu Maidan, Thrissur",
    venueLatitude: 10.5276,
    venueLongitude: 76.2144,
    venueGeofenceRadius: 200,
    startDate,
    endDate,
    status: "upcoming",
    accessCode: "DYFI16TSR",
    createdBy: adminId,
    admins: [adminId],
    currentStage: "registration",
    committeeConfigs: DISTRICTS.map((d, i) => ({
      level: "district",
      committeeIds: [districtCommitteeIds[i]],
      maxDelegates: 25,
    })),
    credentialFormFields: MALAYALAM_CREDENTIAL_FIELDS,
    publicDiscussionSettings: { speechTimeLimit: 3, speechesPerDelegation: 2 },
    settings: { allowPublicRegistration: true, requireAccessCode: true },
    createdAt: new Date(),
    updatedAt: new Date(),
  })
  const conferenceId = conferenceResult.insertedId
  console.log("✓ Conference created: DYFI 16th Kerala State Conference (Thrissur, Aug 19-22 2026)\n")

  // Single-active enforcement: demote every other non-completed conference to draft.
  await db.collection("conferences").updateMany(
    { _id: { $ne: conferenceId }, status: { $nin: ["completed"] } },
    { $set: { status: "draft" } }
  )
  console.log("✓ Other conferences demoted to draft (single active conference enforced)\n")

  // ─── District delegation shells (start fresh — no pre-created delegates) ──
  // Delegates register via the public form, get approved by the Registration
  // Committee, and their account is created at approval time.
  const delegationIds: mongoose.Types.ObjectId[] = []

  for (const dist of DISTRICTS) {
    const token = Buffer.from(`del16-${dist.slug}-${Date.now()}`).toString("base64url").slice(0, 32)
    const committee = await db.collection("committees").findOne({ name: `${dist.name} District Committee` })
    if (!committee) throw new Error(`Committee not found for ${dist.name}`)

    const delResult = await db.collection("delegations").insertOne({
      conference: conferenceId,
      committee: committee._id,
      name: `${dist.name} District Delegation`,
      quota: 25,
      members: [],
      checkInToken: token,
      checkInTokenExpiresAt: new Date(endDate.getTime() + 86400000),
      checkInTokenVersion: 1,
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    delegationIds.push(delResult.insertedId)
  }
  console.log(`✓ District delegation shells created (${DISTRICTS.length} districts, quota 25 each)`)

  // ─── Agenda (4 days: Aug 19-22) ─────────────────────
  const d1 = new Date("2026-08-19T00:00:00+05:30")
  const d2 = new Date("2026-08-20T00:00:00+05:30")
  const d3 = new Date("2026-08-21T00:00:00+05:30")
  const d4 = new Date("2026-08-22T00:00:00+05:30")

  function makeTime(day: Date, h: number, m: number): Date {
    const d = new Date(day)
    d.setHours(h, m, 0, 0)
    return d
  }

  const agendaItems = [
    // Day 1 (Aug 19)
    { day: 1, time: [8, 30], dur: 90, type: "introduction", title: "Registration & Delegate Check-in", speaker: "Credentials Committee", location: "Registration Desk" },
    { day: 1, time: [10, 0], dur: 30, type: "introduction", title: "Screening of DYFI Documentary", speaker: "", location: "Main Stage" },
    { day: 1, time: [10, 30], dur: 30, type: "introduction", title: "Welcome Address by State President", speaker: "Chintha Jerome (State President)", location: "Main Stage" },
    { day: 1, time: [11, 0], dur: 30, type: "committee_report", title: "Presidium Formation & Adoption of Rules", speaker: "State Executive", location: "Main Stage" },
    { day: 1, time: [11, 30], dur: 60, type: "committee_report", title: "State Committee Performance Report 2023-26", speaker: "M Vijin (State Secretary)", location: "Main Stage" },
    { day: 1, time: [12, 30], dur: 15, type: "break", title: "Tea Break", speaker: "", location: "Cafeteria" },
    { day: 1, time: [12, 45], dur: 75, type: "discussion", title: "Discussion on State Report — Part 1", speaker: "District Delegates", location: "Main Stage" },
    { day: 1, time: [14, 0], dur: 60, type: "break", title: "Lunch Break", speaker: "", location: "Dining Hall" },
    { day: 1, time: [15, 0], dur: 60, type: "discussion", title: "Discussion on State Report — Part 2", speaker: "District Delegates", location: "Main Stage" },
    { day: 1, time: [16, 0], dur: 45, type: "prameyam_slot", title: "Prameyam: Constitutional Amendment on Youth Wing Age Limit", speaker: "Prameyam Committee", location: "Main Stage" },
    { day: 1, time: [16, 45], dur: 15, type: "break", title: "Evening Tea Break", speaker: "", location: "Cafeteria" },
    { day: 1, time: [17, 0], dur: 45, type: "committee_report", title: "Finance Committee Report", speaker: "State Treasurer", location: "Main Stage" },
    { day: 1, time: [17, 45], dur: 45, type: "closing", title: "Day 1 Summary & Cultural Programme", speaker: "Presidium", location: "Main Stage" },

    // Day 2 (Aug 20)
    { day: 2, time: [9, 0], dur: 30, type: "introduction", title: "Day 2 Attendance & Credential Verification", speaker: "Credentials Committee", location: "Registration Desk" },
    { day: 2, time: [9, 30], dur: 60, type: "discussion", title: "Open Discussion: Youth and Employment", speaker: "Delegates", location: "Main Stage" },
    { day: 2, time: [10, 30], dur: 30, type: "break", title: "Tea Break", speaker: "", location: "Cafeteria" },
    { day: 2, time: [11, 0], dur: 60, type: "prameyam_slot", title: "Prameyam: Resolution on Education Policy Reform", speaker: "Prameyam Committee", location: "Main Stage" },
    { day: 2, time: [12, 0], dur: 75, type: "discussion", title: "Group Discussion on Organizational Matters", speaker: "District Delegates", location: "Group Halls" },
    { day: 2, time: [13, 15], dur: 60, type: "break", title: "Lunch Break", speaker: "", location: "Dining Hall" },
    { day: 2, time: [14, 15], dur: 60, type: "public_discussion", title: "Public Discussion: Role of Youth in Nation Building", speaker: "Invited Guests & Delegates", location: "Main Stage" },
    { day: 2, time: [15, 15], dur: 30, type: "break", title: "Evening Tea Break", speaker: "", location: "Cafeteria" },
    { day: 2, time: [15, 45], dur: 45, type: "prameyam_slot", title: "Prameyam: Resolution on Environmental Protection", speaker: "Prameyam Committee", location: "Main Stage" },
    { day: 2, time: [16, 30], dur: 60, type: "closing", title: "Day 2 Summary & Cultural Programme", speaker: "Presidium", location: "Main Stage" },

    // Day 3 (Aug 21)
    { day: 3, time: [9, 0], dur: 30, type: "introduction", title: "Day 3 Attendance & Credential Verification", speaker: "Credentials Committee", location: "Registration Desk" },
    { day: 3, time: [9, 30], dur: 60, type: "discussion", title: "Discussion on Upper House Report", speaker: "Upper House Members", location: "Main Stage" },
    { day: 3, time: [10, 30], dur: 30, type: "break", title: "Tea Break", speaker: "", location: "Cafeteria" },
    { day: 3, time: [11, 0], dur: 60, type: "prameyam_slot", title: "Prameyam: Resolution on Digital Rights & Data Privacy", speaker: "Prameyam Committee", location: "Main Stage" },
    { day: 3, time: [12, 0], dur: 75, type: "discussion", title: "Group Discussion: Women's Representation in Committees", speaker: "District Delegates", location: "Group Halls" },
    { day: 3, time: [13, 15], dur: 60, type: "break", title: "Lunch Break", speaker: "", location: "Dining Hall" },
    { day: 3, time: [14, 15], dur: 60, type: "discussion", title: "Open Discussion: Strengthening Youth Movement", speaker: "Delegates", location: "Main Stage" },
    { day: 3, time: [15, 15], dur: 45, type: "public_discussion", title: "Public Meeting at Aranattukara Ground", speaker: "Invited Guests & Leaders", location: "Aranattukara Ground" },
    { day: 3, time: [16, 0], dur: 30, type: "break", title: "Evening Tea Break", speaker: "", location: "Cafeteria" },
    { day: 3, time: [16, 30], dur: 60, type: "closing", title: "Day 3 Summary & Cultural Evening", speaker: "Presidium", location: "Main Stage" },

    // Day 4 (Aug 22)
    { day: 4, time: [9, 0], dur: 45, type: "committee_report", title: "Credentials Committee Report Presentation", speaker: "Credentials Committee Chair", location: "Main Stage" },
    { day: 4, time: [9, 45], dur: 60, type: "committee_proposal", title: "Election of New State Committee", speaker: "Presidium", location: "Main Stage" },
    { day: 4, time: [10, 45], dur: 30, type: "break", title: "Tea Break", speaker: "", location: "Cafeteria" },
    { day: 4, time: [11, 15], dur: 60, type: "committee_proposal", title: "Announcement of New Office Bearers & Felicitation", speaker: "Newly Elected Committee", location: "Main Stage" },
    { day: 4, time: [12, 15], dur: 60, type: "break", title: "Lunch Break", speaker: "", location: "Dining Hall" },
    { day: 4, time: [13, 15], dur: 60, type: "prameyam_slot", title: "Prameyam: Final Conference Resolutions Voting", speaker: "Prameyam Committee", location: "Main Stage" },
    { day: 4, time: [14, 15], dur: 45, type: "introduction", title: "Valedictory Address", speaker: "Chief Guest", location: "Main Stage" },
    { day: 4, time: [15, 0], dur: 30, type: "closing", title: "Vote of Thanks & Dissolution", speaker: "Newly Elected State Secretary", location: "Main Stage" },
  ]

  const dayMap: Record<number, Date> = { 1: d1, 2: d2, 3: d3, 4: d4 }
  for (let i = 0; i < agendaItems.length; i++) {
    const item = agendaItems[i]
    const day = dayMap[item.day]
    const start = makeTime(day, item.time[0], item.time[1])
    const end = new Date(start.getTime() + item.dur * 60000)
    const mappedType = item.type === "public_discussion" ? "discussion" : item.type

    await db.collection("agendaitems").insertOne({
      conference: conferenceId,
      type: mappedType,
      title: item.title,
      description: "",
      startTime: start,
      endTime: end,
      speaker: item.speaker,
      location: item.location,
      day: item.day,
      order: i + 1,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    })
  }
  console.log(`✓ Agenda: ${agendaItems.length} items across 4 days\n`)

  // ─── Conference committee shells (members added after approval) ──
  const committeeTypes = [
    { type: "presidium", name: "Presidium Committee", count: 5 },
    { type: "upper", name: "Upper House Committee", count: 4 },
    { type: "credential", name: "Credentials Committee", count: 4 },
    { type: "prameyam", name: "Prameyam (Motion) Committee", count: 4 },
    { type: "minutes", name: "Minutes Committee", count: 3 },
  ]

  for (const ct of committeeTypes) {
    await db.collection("conferencecommittees").insertOne({
      conference: conferenceId,
      type: ct.type,
      name: ct.name,
      members: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    console.log(`  ✓ ${ct.name}: shell created (0 members — assign from approved delegates)`)
  }
  console.log("")

  // ─── Motions ────────────────────────────────────────
  const motionData = [
    {
      title: "Constitutional Amendment: Membership Age Limit for Youth Wing",
      description: "Proposal to amend the DYFI constitution's membership clause to extend the age limit from 35 to 40 years, ensuring experienced youth leaders can continue contributing.",
      status: "amending",
      amendments: [
        { text: "Change the age limit to 38 instead of 40", status: "pending" },
        { text: "Add a provision for automatic transition to senior wing at 40", status: "accepted" },
      ],
    },
    {
      title: "Resolution on State Education Policy Reform",
      description: "This conference resolves to demand comprehensive reform in Kerala's higher education sector, including increased research funding, industry-academia partnerships, and student welfare measures.",
      status: "drafted",
      amendments: [],
    },
    {
      title: "Resolution on Environmental Protection & Climate Action",
      description: "Call for immediate action on climate change adaptation in Kerala, including mangrove restoration, waste management systems, and renewable energy transition.",
      status: "presented",
      amendments: [
        { text: "Add specific timeline of 2030 for renewable energy targets", status: "pending" },
      ],
    },
    {
      title: "Resolution on Digital Rights & Data Privacy",
      description: "Demand comprehensive data protection legislation and safeguards for citizens' digital rights, including provisions for government transparency.",
      status: "drafted",
      amendments: [],
    },
  ]

  for (const md of motionData) {
    const amendments = md.amendments.map((a) => ({
      proposedBy: adminId,
      proposedByName: "Super Admin",
      text: a.text,
      status: a.status,
      resolvedAt: a.status !== "pending" ? new Date() : undefined,
    }))

    await db.collection("motions").insertOne({
      conference: conferenceId,
      title: md.title,
      description: md.description,
      draftedBy: adminId,
      status: md.status,
      amendments,
      presentedAt: md.status === "presented" || md.status === "amending" ? new Date() : undefined,
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    console.log(`  ✓ Motion: "${md.title}" (${md.status})`)
  }
  console.log("")

  // ─── Delegate credentials / floor requests / speeches ──
  // Skipped — delegates register via the public form and are approved by the
  // Registration Committee; credentials/floor/speeches get created from real users.

  // ─── Minutes ────────────────────────────────────────
  const minuteStages = ["registration", "committee_formation", "inauguration", "reports"]
  const minuteContents = [
    `Conference set up. Registration is open — delegates apply through the portal, district committees approve, and credentials are issued at approval.`,
    "Presidium formed with 5 members. Upper House constituted with 4 senior delegates. Credentials Committee and Minutes Committee formed.",
    "Conference inaugurated by DYFI State President Chintha Jerome at 10:00 AM. Flag hoisting and organizational song performed.",
    "State Secretary M Vijin presented the 3-year performance report. Discussion scheduled for afternoon session. Amendments proposed to the report.",
  ]

  for (let mi = 0; mi < minuteStages.length; mi++) {
    await db.collection("minuteentries").insertOne({
      conference: conferenceId,
      recordedBy: adminId,
      stage: minuteStages[mi],
      content: minuteContents[mi],
      timestamp: new Date(Date.now() - (4 - mi) * 86400000),
      createdAt: new Date(),
    })
  }
  console.log("✓ Minutes: 4 entries recorded\n")

  // ─── Audit logs ─────────────────────────────────────
  const auditActions = [
    { action: "conference_created", details: "DYFI 16th State Conference created with 14 districts" },
    { action: "conference_seeded", details: "Conference seeded with clean slate — public registration enabled" },
    { action: "committee_shells_created", details: "5 conference committee shells created (members assigned after approval)" },
    { action: "agenda_published", details: "4-day agenda with 38 items published" },
    { action: "motion_drafted", details: "4 motions drafted for conference" },
  ]

  for (const aa of auditActions) {
    await db.collection("auditlogs").insertOne({
      action: aa.action,
      performedBy: adminId,
      performedByName: "Super Admin",
      resourceType: "conference",
      resourceId: conferenceId,
      details: aa.details,
      ipAddress: "127.0.0.1",
      userAgent: "seed-script",
      createdAt: new Date(),
    })
  }
  console.log("✓ Audit Logs: 5 entries\n")

  console.log("═══════════════════════════════════════════")
  console.log("  SEED COMPLETE (DYFI 16th State Conference)")
  console.log("═══════════════════════════════════════════")
  console.log("")
  console.log("  Conference: DYFI 16th Kerala State Conference (Thrissur)")
  console.log("  Dates: Aug 19-22, 2026  |  Status: upcoming")
  console.log("  Delegates: none pre-created — register through /register, approve in Registration Committee")
  console.log("  Admin: admin@dyfi.org / admin123")
  console.log("═══════════════════════════════════════════")

  await mongoose.disconnect()
}

seed().catch((e) => { console.error(e); process.exit(1) })
