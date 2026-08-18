import { describe, it, expect } from "vitest"
import { districtCodeFor, generatePassword } from "@/lib/delegate-codes"

describe("districtCodeFor", () => {
  it("maps exact district names", () => {
    expect(districtCodeFor("Thiruvananthapuram")).toBe("TVM")
    expect(districtCodeFor("Thrissur")).toBe("TCR")
    expect(districtCodeFor("Ernakulam")).toBe("EKM")
    expect(districtCodeFor("Kasaragod")).toBe("KSD")
  })

  it("maps 'District Committee' suffixed names", () => {
    expect(districtCodeFor("Thrissur District Committee")).toBe("TCR")
    expect(districtCodeFor("Kozhikode District Committee")).toBe("CLT")
  })

  it("falls back to GEN for unknown/empty/whitespace", () => {
    expect(districtCodeFor("")).toBe("GEN")
    expect(districtCodeFor(null)).toBe("GEN")
    expect(districtCodeFor(undefined)).toBe("GEN")
    expect(districtCodeFor("Somewhere Else")).toBe("GEN")
  })
})

describe("generatePassword", () => {
  const CHARS = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789"

  it("produces the requested length with a valid charset only", () => {
    for (const len of [8, 12, 16]) {
      const pwd = generatePassword(len)
      expect(pwd).toHaveLength(len)
      for (const ch of pwd) expect(CHARS).toContain(ch)
    }
  })

  it("defaults to length 8", () => {
    expect(generatePassword()).toHaveLength(8)
  })

  it("varied across many draws (no obvious collision)", () => {
    const seen = new Set(Array.from({ length: 200 }, () => generatePassword(12)))
    expect(seen.size).toBeGreaterThan(190)
  })
})