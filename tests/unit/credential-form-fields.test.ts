import { describe, it, expect } from "vitest"
import {
  MALAYALAM_CREDENTIAL_FIELDS,
  KERALA_DISTRICTS,
  uniqueSections,
} from "@/lib/credential-form-fields"

const VALID_TYPES = ["text", "number", "tel", "email", "select", "date", "textarea", "yesno", "checkbox"]

describe("MALAYALAM_CREDENTIAL_FIELDS", () => {
  it("has unique keys (each input maps to exactly one field)", () => {
    const keys = MALAYALAM_CREDENTIAL_FIELDS.map((f) => f.key)
    expect(new Set(keys).size).toBe(keys.length)
  })

  it("has unique labels", () => {
    const labels = MALAYALAM_CREDENTIAL_FIELDS.map((f) => f.label)
    expect(new Set(labels).size).toBe(labels.length)
  })

  it("every field has a section, a label and a valid type", () => {
    for (const f of MALAYALAM_CREDENTIAL_FIELDS) {
      expect(f.section?.trim().length).toBeGreaterThan(0)
      expect(f.label.trim().length).toBeGreaterThan(0)
      expect(VALID_TYPES).toContain(f.type)
    }
  })

  it("lists the 14 Kerala districts", () => {
    expect(KERALA_DISTRICTS).toHaveLength(14)
    expect(KERALA_DISTRICTS).toContain("Thrissur")
    expect(KERALA_DISTRICTS).toContain("Kasaragod")
  })

  it("enum fields carry options and blood group has all 8 values", () => {
    const blood = MALAYALAM_CREDENTIAL_FIELDS.find((f) => f.key === "bloodGroup")
    expect(blood?.options).toHaveLength(8)
    expect(blood?.options).toContain("AB-")
  })

  it("required identity fields are marked required", () => {
    for (const key of ["fullName", "district", "whatsapp", "dob"]) {
      const f = MALAYALAM_CREDENTIAL_FIELDS.find((x) => x.key === key)
      expect(f).toBeDefined()
      expect(f!.required).toBe(true)
    }
  })

  it("uniqueSections preserves order and de-duplicates", () => {
    const sections = uniqueSections(MALAYALAM_CREDENTIAL_FIELDS)
    expect(new Set(sections).size).toBe(sections.length)
    expect(sections.join("|")).toBe(
      Array.from(new Set(MALAYALAM_CREDENTIAL_FIELDS.map((f) => f.section))).join("|")
    )
  })
})