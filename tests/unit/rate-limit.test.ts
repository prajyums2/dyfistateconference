import { describe, it, expect, beforeEach, afterEach, vi } from "vitest"
import { rateLimit } from "@/lib/rate-limit"

describe("rateLimit", () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it("allows `limit` calls in a window then blocks", () => {
    const key = `k1:${Date.now()}`
    for (let i = 0; i < 5; i++) expect(rateLimit(key, 5, 10_000)).toBe(true)
    expect(rateLimit(key, 5, 10_000)).toBe(false)
    expect(rateLimit(key, 5, 10_000)).toBe(false)
  })

  it("treats keys independently", () => {
    const a = `ka:${Date.now()}`
    const b = `kb:${Date.now()}`
    for (let i = 0; i < 5; i++) rateLimit(a, 5, 10_000)
    expect(rateLimit(a, 5, 10_000)).toBe(false)
    expect(rateLimit(b, 5, 10_000)).toBe(false)
    expect(rateLimit(b, 5, 10_000)).toBe(true)
  })

  it("refills after the window elapses", () => {
    const key = `k2:${Date.now()}`
    for (let i = 0; i < 5; i++) rateLimit(key, 5, 10_000)
    expect(rateLimit(key, 5, 10_000)).toBe(false)
    vi.advanceTimersByTime(10_001)
    expect(rateLimit(key, 5, 10_000)).toBe(true)
  })
})