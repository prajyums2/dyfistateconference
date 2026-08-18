import { describe, it, expect } from "vitest"
import { credentialHtml } from "@/lib/email"

const base = {
  to: "comrade@example.org",
  name: "K R Rahul",
  loginEmail: "rahul.kumar@gmail.com",
  password: "aB3dEf9!",
  delegateCode: "DYTSR001",
  committeeName: "Thrissur District Committee",
  conferenceTitle: "DYFI 16th Kerala State Conference",
}

describe("credentialHtml (email template)", () => {
  it("greets with Comrade + full name", () => {
    const html = credentialHtml({ ...base, name: "Rahul Kumar" })
    expect(html).toContain("Hello Comrade Rahul Kumar")
  })

  it("contains all credential rows and labels", () => {
    const html = credentialHtml(base)
    expect(html).toContain("rahul.kumar@gmail.com")
    expect(html).toContain("aB3dEf9!")
    expect(html).toContain("DYTSR001")
    expect(html).toContain("Thrissur District Committee")
    for (const label of ["Email", "Password", "Delegate Code", "Committee"]) {
      expect(html).toContain(label)
    }
  })

  it("includes the login CTA and fallback link", () => {
    const html = credentialHtml(base)
    expect(html).toContain("SIGN IN TO YOUR DASHBOARD")
    expect(html).toContain("/login")
  })

  it("escapes HTML in name, password and conference title (XSS guard)", () => {
    const html = credentialHtml({
      ...base,
      name: `<script>alert(1)</script>`,
      password: `<b>&amp;</b>`,
      conferenceTitle: `"><img src=x onerror=alert(1)>`,
    })
    expect(html).not.toContain("<script>")
    expect(html).not.toContain("<img")
    expect(html).toContain("&lt;script&gt;")
    expect(html).toContain("&lt;b&gt;")
    expect(html).toContain("&amp;amp;")
  })

  it("omits the committee row when no committee is given", () => {
    const html = credentialHtml({ ...base, committeeName: "" })
    expect(html).not.toContain(">Committee</")
  })

  it("renders the subtitle when provided", () => {
    const html = credentialHtml({ ...base, conferenceSubtitle: "Thrissur · Aug 19-22, 2026" })
    expect(html).toContain("Thrissur · Aug 19-22, 2026")
  })
})