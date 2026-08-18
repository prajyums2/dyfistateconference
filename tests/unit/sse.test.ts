import { describe, it, expect, vi, beforeEach } from "vitest"
import { subscribe, broadcast } from "@/lib/sse"

let g: { __dyfiSseClients?: Map<string, unknown> }

beforeEach(() => {
  g = globalThis as unknown as { __dyfiSseClients?: Map<string, unknown> }
  if (g.__dyfiSseClients) g.__dyfiSseClients.clear()
})

describe("sse bus", () => {
  it("delivers events to subscribers of the conference", () => {
    const cb = vi.fn()
    subscribe("conf1", cb)
    broadcast("conf1", "registration_requests", { requestId: "x" })
    expect(cb).toHaveBeenCalledTimes(1)
    expect(cb).toHaveBeenCalledWith("registration_requests", { requestId: "x" })
  })

  it("isolates events between conferences", () => {
    const forConf1 = vi.fn()
    const forConf2 = vi.fn()
    subscribe("conf1", forConf1)
    subscribe("conf2", forConf2)
    broadcast("conf1", "e", "data")
    expect(forConf1).toHaveBeenCalledTimes(1)
    expect(forConf2).not.toHaveBeenCalled()
  })

  it("supports multiple subscribers on one conference", () => {
    const a = vi.fn()
    const b = vi.fn()
    subscribe("conf1", a)
    subscribe("conf1", b)
    broadcast("conf1", "e", 1)
    expect(a).toHaveBeenCalledTimes(1)
    expect(b).toHaveBeenCalledTimes(1)
  })

  it("unsubscribe stops delivery", () => {
    const cb = vi.fn()
    const off = subscribe("conf1", cb)
    off()
    broadcast("conf1", "e", 1)
    expect(cb).not.toHaveBeenCalled()
  })

  it("broadcast with no subscribers is a no-op", () => {
    expect(() => broadcast("ghost", "e", {})).not.toThrow()
  })
})