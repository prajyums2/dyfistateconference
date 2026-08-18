import mongoose from "mongoose"
import bcrypt from "bcryptjs"

const MONGODB_URI = process.env.MONGODB_URI || "mongodb://localhost:27017/dyfi-conference"

const MALE_NAMES = [
  "Aadhavan P K", "Abhijith M Nair", "Adarsh S Kumar", "Akhil K Raj", "Amal Dev T", "Anandhu M S",
  "Anoop K S", "Arjun K P", "Arun M S", "Ashwin S Nair", "Basil P Varghese", "Bibin K S",
  "Bineesh K", "Chandrasekhar K", "Dileep K", "Edwin P Jacob", "Emmanuel K", "Faisal M",
  "George K", "Gireesh K P", "Hari Krishnan M", "Irshad K A", "Jagan M S", "Jaison P K",
  "Jithin K", "Jomon K S", "Jose K M", "Karthik S Nair", "Krishna K", "Libin K S",
  "Manoj K", "Mithun M", "Muhammed Shafi K", "Nandu K S", "Navas K A", "Nikhil K R",
  "Pradeep K", "Prasanth K", "Rahul K", "Rajesh M", "Ranju K", "Ratheesh K S",
  "Rohith K", "Sajith K", "Sandeep K", "Sanju M S", "Sarath K", "Shibu K",
  "Sreekumar K", "Sudheesh K", "Sujith K", "Suresh K P", "Tom K George", "Unni K",
  "Varghese K", "Vimal K", "Vishnu K S", "Yadhu K", "Yaser K",
  "Abhay K", "Binoy M", "Cyril K J", "Deepak K", "Ebin K V", "Fredy K",
  "Gokul K S", "Hashim K A", "Ibin K", "Jabir K", "Kannan K", "Lal K",
  "Midhun K", "Nabeel K", "Om Prakash K", "Praveen K", "Rameez K", "Shahid K",
  "Thanveer K", "Ubaid K", "Vijesh K", "Waseem K", "Xavier K P", "Yohan K",
  "Zachariah K", "Arun George", "Binu K S", "Cyriac K", "Dhanesh K", "Eldho K",
  "Gigin K", "Haneesh K", "Jayesh K", "Kiran K S", "Lijesh K", "Muneer K",
]

const FEMALE_NAMES = [
  "Aiswarya M S", "Akhila K", "Anagha P Nair", "Ancy K S", "Anitha K", "Anju M S",
  "Ann Mary P", "Aswathy S", "Bhagya K", "Deepthi M", "Dhanya K", "Divya M S",
  "Gayathri K", "Greeshma M", "Hima K", "Jasna K", "Jissy K S", "Jyothi M",
  "Kavitha K", "Krishnendu M", "Lakshmi K", "Liji K S", "Maya K", "Mini K S",
  "Nandini M", "Nimisha K", "Nisha K", "Parvathy M S", "Prasanna K", "Priya K",
  "Rani K S", "Reena M", "Remya K", "Reshma K", "Roshni K", "Rugma K",
  "Sangeetha K", "Saranya M", "Sethulakshmi K", "Sheeba K", "Simi K S", "Sindhu M",
  "Sneha K", "Sofia K", "Sreeja K", "Sruthi M S", "Swathi K", "Tessa K",
  "Uma K", "Vidya K S",
  "Abhirami K", "Bindhu K S", "Chitra M", "Deepa K", "Elsamma K", "Geethu K",
  "Harsha K", "Indu M", "Jaya K S", "Karthika M", "Lekshmi K", "Mariya K",
  "Nayana K", "Omana K", "Pooja K", "Rashmi K", "Shalini K", "Thankam K",
  "Valsala K", "Yamuna K",
]

const SURNAMES = [
  "", " M", " S", " K", " P", " Nair", " Menon", " Nambiar", " Pillai", " Kurup",
]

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

let maleIdx = 0
let femaleIdx = 0

function pickName(isFemale = false): string {
  if (isFemale) {
    const name = FEMALE_NAMES[femaleIdx % FEMALE_NAMES.length]
    femaleIdx++
    return name
  }
  const name = MALE_NAMES[maleIdx % MALE_NAMES.length]
  maleIdx++
  return name
}

function generatePhone(): string {
  const prefixes = ["9446", "9447", "9495", "9946", "8547", "8606", "8089", "9656", "9633", "9526"]
  const prefix = prefixes[Math.floor(Math.random() * prefixes.length)]
  const suffix = String(Math.floor(100000 + Math.random() * 900000))
  return prefix + suffix
}

async function seed() {
  console.log("Connecting to MongoDB...")
  await mongoose.connect(MONGODB_URI)
  const db = mongoose.connection.db!
  console.log("Connected.\n")

  // Clear existing data
  console.log("Clearing existing data...")
  const collections = await db.listCollections().toArray()
  for (const col of collections) {
    await db.collection(col.name).deleteMany({})
  }
  console.log("All collections cleared.\n")

  // ─── 1. Super Admin ──────────────────────────────────
  const hashedPassword = await bcrypt.hash("admin123", 12)
  const adminResult = await db.collection("users").insertOne({
    email: "admin@dyfi.org",
    password: hashedPassword,
    name: "Super Admin",
    role: "super_admin",
    organization: "DYFI Central Committee",
    createdAt: new Date(),
    updatedAt: new Date(),
  })
  const adminId = adminResult.insertedId
  console.log("✓ Super Admin created: admin@dyfi.org / admin123")

  // ─── 2. Committees ───────────────────────────────────
  const centralResult = await db.collection("committees").insertOne({
    name: "DYFI Central Committee",
    level: "central",
    parent: null,
    children: [],
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  })
  const centralId = centralResult.insertedId

  const keralaResult = await db.collection("committees").insertOne({
    name: "Kerala State Committee",
    level: "state",
    parent: centralId,
    children: [],
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  })
  const keralaId = keralaResult.insertedId
  await db.collection("committees").updateOne({ _id: centralId }, { $set: { children: [keralaId] } })

  const districtCommitteeIds: mongoose.Types.ObjectId[] = []
  for (const dist of DISTRICTS) {
    const result = await db.collection("committees").insertOne({
      name: `${dist.name} District Committee`,
      level: "district",
      parent: keralaId,
      children: [],
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    districtCommitteeIds.push(result.insertedId)
  }
  await db.collection("committees").updateOne({ _id: keralaId }, { $set: { children: districtCommitteeIds } })
  console.log(`✓ Committees created: Central → Kerala → ${DISTRICTS.length} Districts`)

  // ─── 3. Conference ───────────────────────────────────
  const startDate = new Date("2026-09-25T09:00:00+05:30")
  const endDate = new Date("2026-09-27T17:00:00+05:30")

  const conferenceResult = await db.collection("conferences").insertOne({
    title: "DYFI Kerala State Conference 2026",
    slug: "kerala-state-conference-2026",
    level: "state",
    description: "The 5th State Conference of DYFI Kerala. Theme: 'Youth for Progress - Building a Just Society'. Delegates from all 14 districts will participate.",
    venue: "Kerala International Convention Center, Kochi",
    startDate,
    endDate,
    status: "upcoming",
    accessCode: "KERALA2026",
    createdBy: adminId,
    admins: [adminId],
    currentStage: "registration",
    committeeConfigs: DISTRICTS.map((d, i) => ({
      level: "district",
      committeeIds: [districtCommitteeIds[i]],
      maxDelegates: 25,
    })),
     credentialFormFields: (() => {
       // eslint-disable-next-line @typescript-eslint/no-var-requires
       const { MALAYALAM_CREDENTIAL_FIELDS } = require("../src/lib/credential-form-fields")
       return MALAYALAM_CREDENTIAL_FIELDS
     })(),
     publicDiscussionSettings: { speechTimeLimit: 3, speechesPerDelegation: 2 },
    settings: { allowPublicRegistration: false, requireAccessCode: true },
    createdAt: new Date(),
    updatedAt: new Date(),
  })
  const conferenceId = conferenceResult.insertedId
  console.log("✓ Conference created: DYFI Kerala State Conference 2026")

  // ─── 4. Delegations & Pre-Registered Delegates ──────
  const delegationIds: mongoose.Types.ObjectId[] = []
  const allDelegateIds: mongoose.Types.ObjectId[] = []
  const allDelegateUsers: { userId: mongoose.Types.ObjectId; delegationId: mongoose.Types.ObjectId; name: string; committeeIdx: number }[] = []
  const checkedInDelegates: { userId: mongoose.Types.ObjectId; name: string; phone: string }[] = []

  const delegatePassword = await bcrypt.hash("dyfi@123", 12)

  for (let di = 0; di < DISTRICTS.length; di++) {
    const dist = DISTRICTS[di]
    const delegateCount = 20
    const members = []
    const names: string[] = []

    for (let mi = 0; mi < delegateCount; mi++) {
      const isFemale = mi % 3 === 1
      const name = pickName(isFemale)
      names.push(name)
      const phone = generatePhone()
      const isCheckedIn = mi < 15 // 75% checked in
      members.push({
        name,
        phone,
        isCheckedIn,
        checkedInAt: isCheckedIn ? new Date(Date.now() - Math.random() * 86400000 * 7) : undefined,
        checkedInPhone: isCheckedIn ? phone : undefined,
      })
    }

    const token = Buffer.from(`del-${dist.slug}-${Date.now()}`).toString("base64url").slice(0, 32)

    const delResult = await db.collection("delegations").insertOne({
      conference: conferenceId,
      committee: districtCommitteeIds[di],
      name: `${dist.name} District Delegation`,
      quota: 25,
      members,
      checkInToken: token,
      checkInTokenExpiresAt: new Date(endDate.getTime() + 86400000),
      checkInTokenVersion: 1,
      checkedInBy: "admin@dyfi.org",
      checkedInAt: new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    const delegationId = delResult.insertedId
    delegationIds.push(delegationId)

    // Create user accounts for all delegates
    for (let mi = 0; mi < delegateCount; mi++) {
      const name = names[mi]
      const phone = members[mi].phone
      const email = `delegate.${dist.slug}.${mi + 1}@dyfi.org`
      const userResult = await db.collection("users").insertOne({
        email,
        password: delegatePassword,
        name,
        role: "delegate",
        organization: `${dist.name} District Committee`,
        phone,
        delegationId,
        digitalIdToken: `DIG-${dist.slug.toUpperCase()}-${String(mi + 1).padStart(3, "0")}`,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      allDelegateIds.push(userResult.insertedId)
      allDelegateUsers.push({ userId: userResult.insertedId, delegationId, name, committeeIdx: di })

      // Create registration record (required for dashboard to work)
      await db.collection("registrations").insertOne({
        conference: conferenceId,
        delegate: userResult.insertedId,
        committee: districtCommitteeIds[di],
        status: members[mi].isCheckedIn ? "checked_in" : "pending",
        qrCode: `QR-${dist.slug}-${mi + 1}-${Date.now()}`,
        checkedInAt: members[mi].isCheckedIn ? new Date() : undefined,
        createdAt: new Date(),
        updatedAt: new Date(),
      })

      if (members[mi].isCheckedIn) {
        checkedInDelegates.push({ userId: userResult.insertedId, name, phone })
      }
    }

    console.log(`  ✓ ${dist.name}: ${delegateCount} delegates (${names[0]}...${names[delegateCount - 1]})`)
  }
  console.log(`✓ Total: ${allDelegateIds.length} delegates created (password: dyfi@123)`)

  const totalDelegates = allDelegateIds.length

  // ─── 5. Agenda Items (2 days) ────────────────────────
  const day1 = new Date("2026-07-24T00:00:00+05:30")
  const day2 = new Date("2026-07-25T00:00:00+05:30")

  function makeTime(day: Date, h: number, m: number): Date {
    const d = new Date(day)
    d.setHours(h, m, 0, 0)
    return d
  }

  const agendaItems = [
    // Day 1: July 24
    { day: 1, time: [9, 0], dur: 30, type: "introduction", title: "Registration & Delegate Check-in", speaker: "District Secretaries", location: "Main Lobby" },
    { day: 1, time: [9, 30], dur: 15, type: "introduction", title: "Screening of DYFI Documentary", speaker: "", location: "Main Hall" },
    { day: 1, time: [9, 45], dur: 30, type: "introduction", title: "Welcome Address by State President", speaker: "Adv. K M Noushad", location: "Main Hall" },
    { day: 1, time: [10, 15], dur: 15, type: "introduction", title: "Presidium Formation", speaker: "State Executive", location: "Main Hall" },
    { day: 1, time: [10, 30], dur: 60, type: "committee_report", title: "State Committee Performance Report 2022-26", speaker: "P K Navas (State Secretary)", location: "Main Hall" },
    { day: 1, time: [11, 30], dur: 15, type: "break", title: "Tea Break", speaker: "", location: "Cafeteria" },
    { day: 1, time: [11, 45], dur: 60, type: "discussion", title: "Discussion on State Report — Part 1", speaker: "District Delegates", location: "Main Hall" },
    { day: 1, time: [12, 45], dur: 45, type: "prameyam_slot", title: "Prameyam: Amendment to DYFI Constitution — Clause 5", speaker: "M S Binu (Constitutional Advisor)", location: "Main Hall" },
    { day: 1, time: [13, 30], dur: 60, type: "break", title: "Lunch Break", speaker: "", location: "Dining Hall" },
    { day: 1, time: [14, 30], dur: 45, type: "discussion", title: "Discussion on State Report — Part 2", speaker: "District Delegates", location: "Main Hall" },
    { day: 1, time: [15, 15], dur: 30, type: "prameyam_slot", title: "Prameyam: Resolution on Education Policy", speaker: "Adv. P P Suneer", location: "Main Hall" },
    { day: 1, time: [15, 45], dur: 30, type: "break", title: "Evening Tea Break", speaker: "", location: "Cafeteria" },
    { day: 1, time: [16, 15], dur: 45, type: "discussion", title: "Discussion on Upper House Report", speaker: "Upper House Members", location: "Main Hall" },
    { day: 1, time: [17, 0], dur: 60, type: "committee_report", title: "Finance Committee Report", speaker: "State Treasurer", location: "Main Hall" },
    { day: 1, time: [18, 0], dur: 30, type: "closing", title: "Day 1 Summary & Announcements", speaker: "Presidium", location: "Main Hall" },

    // Day 2: July 25
    { day: 2, time: [8, 30], dur: 30, type: "introduction", title: "Day 2 Registration & Attendance", speaker: "Credentials Committee", location: "Main Lobby" },
    { day: 2, time: [9, 0], dur: 60, type: "discussion", title: "Open Discussion: Youth and Employment", speaker: "Delegates", location: "Main Hall" },
    { day: 2, time: [10, 0], dur: 30, type: "prameyam_slot", title: "Prameyam: Resolution on Environmental Protection", speaker: "Kerala State Executive", location: "Main Hall" },
    { day: 2, time: [10, 30], dur: 30, type: "break", title: "Tea Break", speaker: "", location: "Cafeteria" },
    { day: 2, time: [11, 0], dur: 60, type: "public_discussion", title: "Public Discussion: Role of Youth in Nation Building", speaker: "Invited Guests & Delegates", location: "Main Hall" },
    { day: 2, time: [12, 0], dur: 45, type: "committee_report", title: "Credentials Committee Report Presentation", speaker: "Credentials Committee Chair", location: "Main Hall" },
    { day: 2, time: [12, 45], dur: 60, type: "break", title: "Lunch Break", speaker: "", location: "Dining Hall" },
    { day: 2, time: [13, 45], dur: 60, type: "committee_proposal", title: "New Committee Election & Formation", speaker: "Presidium", location: "Main Hall" },
    { day: 2, time: [14, 45], dur: 30, type: "prameyam_slot", title: "Final Prameyam: Conference Resolutions Voting", speaker: "Presidium", location: "Main Hall" },
    { day: 2, time: [15, 15], dur: 15, type: "break", title: "Tea Break", speaker: "", location: "Cafeteria" },
    { day: 2, time: [15, 30], dur: 30, type: "introduction", title: "Valedictory Address", speaker: "Chief Guest — T K S Sajith (All India Joint Secretary)", location: "Main Hall" },
    { day: 2, time: [16, 0], dur: 15, type: "closing", title: "Vote of Thanks & Dissolution", speaker: "Newly Elected State Secretary", location: "Main Hall" },
  ]

  for (let i = 0; i < agendaItems.length; i++) {
    const item = agendaItems[i]
    const day = item.day === 1 ? day1 : day2
    const start = makeTime(day, item.time[0], item.time[1])
    const end = new Date(start.getTime() + item.dur * 60000)

    // Map type field - "public_discussion" isn't in the enum, treat as "discussion"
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
  console.log(`✓ Agenda: ${agendaItems.length} items across 2 days`)

  // ─── 6. Conference Committees ────────────────────────
  const committeeTypes = [
    { type: "presidium", name: "Presidium Committee", count: 5 },
    { type: "upper", name: "Upper House Committee", count: 4 },
    { type: "credential", name: "Credentials Committee", count: 4 },
    { type: "prameyam", name: "Prameyam (Motion) Committee", count: 4 },
    { type: "minutes", name: "Minutes Committee", count: 3 },
  ]

  let uid = 0
  for (const ct of committeeTypes) {
    const members = []
    for (let m = 0; m < ct.count; m++) {
      const delegateUser = allDelegateUsers[uid % allDelegateUsers.length]
      uid++
      members.push({
        delegate: delegateUser.userId,
        role: m === 0 ? "chair" : m === 1 ? "vice_chair" : "member",
      })
    }
    await db.collection("conferencecommittees").insertOne({
      conference: conferenceId,
      type: ct.type,
      name: ct.name,
      members,
      formedAt: new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    console.log(`  ✓ ${ct.name}: ${ct.count} members`)
  }

  // ─── 7. Motions ──────────────────────────────────────
  const motionData = [
    {
      title: "Constitutional Amendment: Youth Membership Age Limit",
      description: "Proposal to amend the DYFI constitution's membership clause to extend the age limit from 35 to 40 years, ensuring experienced youth leaders can continue contributing.",
      status: "passed",
      amendments: [
        { text: "Change the age limit to 38 instead of 40", status: "rejected" },
        { text: "Add a provision for automatic transition to senior wing at 40", status: "accepted" },
      ],
    },
    {
      title: "Resolution on State Education Policy Reform",
      description: "This conference resolves to demand comprehensive reform in Kerala's higher education sector, including increased research funding, industry-academia partnerships, and student welfare measures.",
      status: "amending",
      amendments: [
        { text: "Include specific allocation of 5% of state budget for research", status: "pending" },
        { text: "Add clause on digital infrastructure in all government colleges", status: "accepted" },
      ],
    },
    {
      title: "Environmental Protection & Climate Action Resolution",
      description: "Call for immediate action on climate change adaptation in Kerala, including mangrove restoration, waste management systems, and renewable energy transition.",
      status: "amending",
      amendments: [
        { text: "Add specific timeline of 2030 for renewable energy targets", status: "pending" },
      ],
    },
  ]

  for (const md of motionData) {
    const draftUser = allDelegateUsers[Math.floor(Math.random() * allDelegateUsers.length)]
    const amendments = md.amendments.map((a, i) => {
      const propUser = allDelegateUsers[(i + 3) % allDelegateUsers.length]
      return {
        proposedBy: propUser.userId,
        proposedByName: propUser.name,
        text: a.text,
        status: a.status,
        resolvedAt: a.status !== "pending" ? new Date() : undefined,
      }
    })

    await db.collection("motions").insertOne({
      conference: conferenceId,
      title: md.title,
      description: md.description,
      draftedBy: draftUser.userId,
      status: md.status,
      amendments,
      presentedAt: new Date(),
      resolvedAt: md.status === "passed" || md.status === "failed" ? new Date() : undefined,
      resultSummary: md.status === "passed" ? "Motion passed with majority." : undefined,
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    console.log(`  ✓ Motion: "${md.title}" (${md.status})`)
  }

  // ─── 10. Delegate Credentials ────────────────────────
  const bloodGroups = ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"]
  const actors = ["Mohanlal", "Mammootty", "Dulquer Salmaan", "Fahadh Faasil", "Tovino Thomas", "Prithviraj", "Nivin Pauly", "Kunchacko Boban"]
  const footballers = ["Salah", "Messi", "Ronaldo", "Mbappe", "Neymar", "Haaland", "Kane", "De Bruyne"]

  for (let ci = 0; ci < allDelegateUsers.length; ci++) {
    const du = allDelegateUsers[ci]
    const dob = new Date(1985 + Math.floor(Math.random() * 20), Math.floor(Math.random() * 12), Math.floor(Math.random() * 28) + 1)
    const hasCases = ci % 7 === 0

    await db.collection("delegatecredentials").insertOne({
      conference: conferenceId,
      delegate: du.userId,
      data: {
        fullName: du.name,
        dob: dob.toISOString().slice(0, 10),
        bloodGroup: bloodGroups[Math.floor(Math.random() * bloodGroups.length)],
        favoriteActor: actors[Math.floor(Math.random() * actors.length)],
        favoriteFootballPlayer: footballers[Math.floor(Math.random() * footballers.length)],
        pendingCases: hasCases ? "yes" : "no",
        pendingCaseDetails: hasCases ? "Minor traffic violation case pending in Hon'ble Court" : "",
      },
      submittedAt: new Date(Date.now() - Math.random() * 86400000 * 14),
      createdAt: new Date(),
      updatedAt: new Date(),
    })
  }
  console.log(`✓ Credentials: ${allDelegateUsers.length} delegate submissions`)

  // ─── 11. Floor Requests ──────────────────────────────
  const floorTopics = ["State Report Discussion", "Education Policy", "Employment Generation", "Environmental Issues", "Women's Empowerment"]
  for (let fi = 0; fi < 5; fi++) {
    const du = allDelegateUsers[fi * 3]
    const statuses: Array<"waiting" | "speaking" | "done" | "cancelled"> = ["waiting", "waiting", "speaking", "done", "done"]
    // Find delegation name
    const del = DISTRICTS[du.committeeIdx]
    const delName = `${del.name} District Delegation`

    await db.collection("floorrequests").insertOne({
      conference: conferenceId,
      delegate: du.userId,
      delegateName: du.name,
      delegationName: delName,
      topic: floorTopics[fi],
      status: statuses[fi],
      order: fi + 1,
      duration: 3,
      speechStartedAt: statuses[fi] === "speaking" || statuses[fi] === "done" ? new Date() : undefined,
      speechEndedAt: statuses[fi] === "done" ? new Date() : undefined,
      createdAt: new Date(Date.now() - (5 - fi) * 3600000),
      updatedAt: new Date(),
    })
  }
  console.log("✓ Floor Requests: 5 created")

  // ─── 12. Public Discussion Speeches ──────────────────
  for (let si = 0; si < 8; si++) {
    const du = allDelegateUsers[si * 4]
    const del = DISTRICTS[du.committeeIdx]
    const topics = ["state_report", "upper_report", "general"] as const
    const delName = `${del.name} District Delegation`

    await db.collection("speeches").insertOne({
      conference: conferenceId,
      delegation: du.delegationId,
      delegate: du.userId,
      delegateName: du.name,
      delegationName: delName,
      topic: topics[si % 3],
      duration: 3,
      order: si + 1,
      spokenAt: new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
    })
  }
  console.log("✓ Speeches: 8 added for public discussion")

  // ─── 13. Conference Minutes ──────────────────────────
  const minuteStages = ["registration", "committee_formation", "inauguration", "reports"]
  const minuteContents = [
    `Registration completed successfully. Total ${totalDelegates} delegates registered from ${DISTRICTS.length} districts. Credentials committee verified all documents.`,
    "Presidium formed with 5 members. Upper House constituted with 4 senior delegates. Credentials Committee and Minutes Committee formed.",
    "Conference inaugurated by DYFI State President Adv. K M Noushad at 10:00 AM. Flag hoisting and organizational song performed.",
    "State Secretary presented the 4-year performance report. Discussion scheduled for afternoon session. 3 amendments proposed to the report.",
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
  console.log("✓ Minutes: 4 entries recorded")

  // ─── 14. Audit Logs ──────────────────────────────────
  const auditActions = [
    { action: "conference_created", details: `Conference created with ${DISTRICTS.length} districts` },
    { action: "delegation_seeded", details: `${totalDelegates} delegates registered` },
    { action: "committee_formed", details: "All 5 conference committees formed" },
    { action: "agenda_published", details: "2-day agenda with 27 items published" },
    { action: "motion_drafted", details: "3 motions drafted for conference" },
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
  console.log("✓ Audit Logs: 5 entries")

  console.log("\n═══════════════════════════════════════════")
  console.log("  SEED COMPLETE")
  console.log("═══════════════════════════════════════════")
  console.log("")
  console.log("  Super Admin: admin@dyfi.org / admin123")
  console.log(`  Delegates: ${allDelegateIds.length} users (password: dyfi@123)`)
  console.log(`  Districts: ${DISTRICTS.length}`)
  console.log(`  Delegates per district: 20`)
  console.log(`  Agenda items: ${agendaItems.length}`)
  console.log(`  Conference committees: ${committeeTypes.length}`)
  console.log(`  Motions: ${motionData.length}`)
  console.log(`  Delegate credentials: ${allDelegateUsers.length}`)
  console.log(`  Floor requests: ${floorTopics.length}`)
  console.log(`  Speeches: 8`)
  console.log(`  Minutes: ${minuteStages.length}`)
  console.log("")
  console.log("  Conference URL: /admin")
  console.log("  Dashboard (delegate): /dashboard")
  console.log("═══════════════════════════════════════════")

  await mongoose.disconnect()
}

seed().catch(console.error)
