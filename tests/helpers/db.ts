// Test DB helpers — uses dynamic imports so tests can set process.env.MONGODB_URI
// BEFORE any module that pulls in mongoose is evaluated (see src/lib/db/mongoose.ts,
// which reads the env var at import time).
//
// Design: a single mongod is started for the whole vitest run and its URI is
// persisted in process.env.__TEST_MONGOD_URI so every test file reuses ONE
// MongoDB-memory-server instance, even though vitest isolates module registries
// between files.

type MongooseModule = typeof import("mongoose")

export async function startMemoryDb(): Promise<string> {
  const existing = process.env.__TEST_MONGOD_URI
  if (existing) {
    process.env.MONGODB_URI = existing
    return existing
  }
  const { MongoMemoryServer } = await import("mongodb-memory-server")
  const mongod = await MongoMemoryServer.create()
  const uri = mongod.getUri()
  process.env.__TEST_MONGOD_URI = uri
  process.env.MONGODB_URI = uri
  ;(globalThis as Record<string, unknown>).__dyfiTestMongod = mongod
  return uri
}

export async function stopMemoryDb() {
  const mongod = (globalThis as Record<string, unknown>).__dyfiTestMongod as
    | { stop: () => Promise<void> }
    | undefined
  if (mongod) await mongod.stop()
  delete (globalThis as Record<string, unknown>).__dyfiTestMongod
  delete process.env.__TEST_MONGOD_URI
}

export async function connectTestDb() {
  if (!process.env.__TEST_MONGOD_URI) {
    throw new Error("startMemoryDb() must run before connectTestDb()")
  }
  const { connectDB } = await import("@/lib/db/mongoose")
  await connectDB()
}

export async function disconnectTestDb() {
  const mongoose = (await import("mongoose")) as MongooseModule
  if (mongoose.default.connection.readyState !== 0) {
    await mongoose.default.disconnect()
  }
}

export async function clearDb() {
  const mongoose = (await import("mongoose")) as MongooseModule
  const db = mongoose.default.connection
  if (db.readyState !== 1) return
  const collections = await db.db.collections()
  for (const c of collections) await c.deleteMany({})
}