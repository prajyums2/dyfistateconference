import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest"
import { mockAuth } from "../helpers/auth-mock"
import { startMemoryDb, connectTestDb, disconnectTestDb, clearDb } from "../helpers/db"

// No static imports of mongoose-touching modules — they are loaded dynamically
// after startMemoryDb() sets MONGODB_URI (see tests/helpers/db.ts).
const auth = mockAuth()

let Conference: any
let Committee: any
let User: any
let ConferenceCommittee: any

let conferenceId: string
let otherConferenceId: string
let superAdminId: string
let adminId: string // admin of conferenceId
let delegateId: string
let memberId: string
let committeeIds: string[]

beforeAll(async () => {
  await startMemoryDb()
  await connectTestDb()

  const Conf = await import("@/lib/db/models/Conference")
  const Com = await import("@/lib/db/models/Committee")
  const Usr = await import("@/lib/db/models/User")
  const Cc = await import("@/lib/db/models/ConferenceCommittee")
  Conference = Conf.Conference
  Committee = Com.Committee
  User = Usr.User
  ConferenceCommittee = Cc.ConferenceCommittee

  superAdminId = String((await User.create({ name: "Root", email: "root@test.org", password: "x", role: "super_admin" }))._id)
  adminId = String((await User.create({ name: "Conf Admin", email: "confadmin@test.org", password: "x", role: "admin" }))._id)

  const committee = await Committee.create({ name: "Thrissur District Committee", level: "district", isActive: true })
  committeeIds = [String(committee._id)]

  const conf = await Conference.create({
    title: "Test Conference",
    slug: "test-conference",
    level: "state",
    venue: "Thrissur",
    startDate: new Date("2026-08-19"),
    endDate: new Date("2026-08-22"),
    status: "upcoming",
    accessCode: "TEST",
    createdBy: superAdminId,
    admins: [adminId],
    committeeConfigs: [{ level: "district", committeeIds, maxDelegates: 25 }],
    settings: { allowPublicRegistration: true, requireAccessCode: true },
  })
  conferenceId = String(conf._id)

  const other = await Conference.create({
    title: "Other Conference",
    slug: "other-conference",
    level: "district",
    venue: "Kochi",
    startDate: new Date("2026-09-01"),
    endDate: new Date("2026-09-02"),
    status: "upcoming",
    accessCode: "OTHER",
    createdBy: superAdminId,
    admins: [adminId],
    committeeConfigs: [],
    settings: { allowPublicRegistration: true, requireAccessCode: true },
  })
  otherConferenceId = String(other._id)

  delegateId = String((await User.create({ name: "Delegate", email: "del1@test.org", password: "x", role: "delegate" }))._id)
  memberId = String((await User.create({ name: "Committee Member", email: "member@test.org", password: "x", role: "delegate" }))._id)
})

afterAll(async () => {
  unknownResources()
  await disconnectTestDb()
  await stopMemoryDbSafe()
})

async function stopMemoryDbSafe() {
  const { stopMemoryDb } = await import("../helpers/db")
  await stopMemoryDb()
}

async function unknownResources() {
  // ensure no dangling model instances keep the event loop busy after teardown
  await clearDb()
}

beforeEach(async () => {
  await clearDb()
  // Re-seed minimal role fixtures each run
  const rootRes = await User.create({ name: "Root", email: "root@test.org", password: "x", role: "super_admin" })
  superAdminId = String(rootRes._id)
  const adm = await User.create({ name: "Conf Admin", email: "confadmin@test.org", password: "x", role: "admin" })
  adminId = String(adm._id)
  const del = await User.create({ name: "Delegate", email: "del1@test.org", password: "x", role: "delegate" })
  delegateId = String(del._id)
  const member = await User.create({ name: "Committee Member", email: "member@test.org", password: "x", role: "delegate" })
  memberId = String(member._id)

  await Conference.updateOne({ _id: conferenceId }, { $set: { admins: [adminId] } })
  await Conference.updateOne({ _id: otherConferenceId }, { $set: { admins: [adminId] } })
})

describe("requireRole", () => {
  let api: any
  beforeAll(async () => {
    const m = await import("@/lib/api-helpers")
    api = m
  })

  it("returns 401 for anonymous", async () => {
    auth.setSession(null)
    const res = await api.requireRole("super_admin")()
    expect("error" in res).toBe(true)
    expect(res.error.status).toBe(401)
  })

  it("allows the required role", async () => {
    auth.setSession({ user: { id: superAdminId, name: "Root", email: "root@test.org", role: "super_admin" }, expires: "" })
    const res = await api.requireRole("super_admin")()
    expect("session" in res).toBe(true)
  })

  it("forbids the wrong role", async () => {
    auth.session("delegate", delegateId)
    const res = await api.requireRole("super_admin")()
    expect("error" in res).toBe(true)
    expect(res.error.status).toBe(403)
  })

  it("supports a role allow-list", async () => {
    auth.session("admin", adminId)
    const res = await api.requireRole(["super_admin", "admin"])()
    expect("session" in res).toBe(true)
  })
})

describe("requireSuperAdmin", () => {
  let api: any
  beforeAll(async () => {
    const m = await import("@/lib/api-helpers")
    api = m
  })

  it("forbids plain admin", async () => {
    auth.session("admin", adminId)
    const res = await api.requireSuperAdmin()()
    expect("error" in res).toBe(true)
    expect(res.error.status).toBe(403)
  })

  it("allows super_admin", async () => {
    auth.session("super_admin", superAdminId)
    const res = await api.requireSuperAdmin()()
    expect("session" in res).toBe(true)
  })
})

describe("requireConferenceAdmin", () => {
  let api: any
  beforeAll(async () => {
    const m = await import("@/lib/api-helpers")
    api = m
  })

  it("allows the conference admin", async () => {
    auth.session("admin", adminId)
    const res = await api.requireConferenceAdmin(conferenceId)()
    expect("session" in res).toBe(true)
  })

  it("forbids an admin who is not listed for this conference", async () => {
    const rand = await User.create({ name: "Other Admin", email: "other@test.org", password: "x", role: "admin" })
    auth.session("admin", String(rand._id))
    const res = await api.requireConferenceAdmin(conferenceId)()
    expect("error" in res).toBe(true)
    expect(res.error.status).toBe(403)
  })

  it("forbids admin of another conference (IDOR guard)", async () => {
    const otherAdmin = await User.create({ name: "OtherConf Admin", email: "conf2@test.org", password: "x", role: "admin" })
    await Conference.updateOne({ _id: otherConferenceId }, { $set: { admins: [otherAdmin._id] } })
    auth.session("admin", String(otherAdmin._id))
    const res = await api.requireConferenceAdmin(conferenceId)()
    expect("error" in res).toBe(true)
    expect(res.error.status).toBe(403)
  })

  it("forbids delegate", async () => {
    auth.session("delegate", delegateId)
    const res = await api.requireConferenceAdmin(conferenceId)()
    expect("error" in res).toBe(true)
    expect(res.error.status).toBe(403)
  })

  it("super_admin bypasses conference membership", async () => {
    auth.session("super_admin", superAdminId)
    const res = await api.requireConferenceAdmin(conferenceId)()
    expect("session" in res).toBe(true)
  })

  it("returns 404 for a nonexistent conference", async () => {
    auth.session("admin", adminId)
    const res = await api.requireConferenceAdmin(new mongooseObjectId())()
    expect("error" in res).toBe(true)
    expect(res.error.status).toBe(404)
  })
})

describe("requireConferenceAdminOrCommittee", () => {
  let api: any
  beforeAll(async () => {
    const m = await import("@/lib/api-helpers")
    api = m
  })

  it("allows a committee member of the requested type", async () => {
    await ConferenceCommittee.create({
      conference: conferenceId,
      name: "Credentials",
      type: "credential",
      committee: committeeIds[0],
      members: [{ delegate: memberId, role: "member" }],
    })
    auth.session("delegate", memberId)
    const res = await api.requireConferenceAdminOrCommittee(conferenceId, ["credential"])()
    expect("session" in res).toBe(true)
  })

  it("forbids a delegate outside the committee", async () => {
    auth.session("delegate", delegateId)
    const res = await api.requireConferenceAdminOrCommittee(conferenceId, ["credential"])()
    expect("error" in res).toBe(true)
    expect(res.error.status).toBe(403)
  })

  it("forbids a member of a different committee type", async () => {
    await ConferenceCommittee.create({
      conference: conferenceId,
      name: "Minutes",
      type: "minutes",
      committee: committeeIds[0],
      members: [{ delegate: memberId, role: "member" }],
    })
    auth.session("delegate", memberId)
    const res = await api.requireConferenceAdminOrCommittee(conferenceId, ["credential"])()
    expect("error" in res).toBe(true)
    expect(res.error.status).toBe(403)
  })
})

function newObjectId() {
  return "64f8c8c8c8c8c8c8c8c8c8c8"
}
// re-export to keep call sites tidy
function mongooseObjectId() {
  return newObjectId()
}