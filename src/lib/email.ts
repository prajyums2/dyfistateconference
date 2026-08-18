import nodemailer from "nodemailer"

export interface CredentialEmail {
  to: string
  name: string
  loginEmail: string
  password: string
  delegateCode: string
  committeeName?: string
  conferenceTitle?: string
  conferenceSubtitle?: string
}

let transport: ReturnType<typeof nodemailer.createTransport> | null = null

export function isEmailConfigured() {
  return Boolean(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD)
}

function getTransport() {
  if (!isEmailConfigured()) {
    throw new Error("GMAIL_USER / GMAIL_APP_PASSWORD not configured")
  }
  if (!transport) {
    transport = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 587,
      secure: false,
      auth: {
        user: process.env.GMAIL_USER,
        pass: process.env.GMAIL_APP_PASSWORD,
      },
    })
  }
  return transport
}

function appUrl() {
  return process.env.APP_URL || process.env.NEXTAUTH_URL || "http://localhost:3000"
}

function escapeHtml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

// HTML email template derived from the "Delegate Credential Email" screen
// (DYFI Light Conference design system) — table-based, inline styles only,
// compatible with Gmail, Apple Mail and Outlook.
export function credentialHtml(opts: CredentialEmail): string {
  const loginUrl = `${appUrl()}/login`
  const conference = opts.conferenceTitle || "Conference"
  const headline = `Arial, 'Segoe UI', Helvetica, sans-serif`
  const bodyFont = `Arial, 'Segoe UI', Helvetica, sans-serif`
  const mono = `Consolas, Menlo, 'Courier New', monospace`
  const red = "#e62e2e"
  const ink = "#18181b"
  const muted = "#52525b"
  const faintBorder = "#e4e4e7"
  const softFill = "#f8f8f8"

  const credentialRows = [
    { label: "Email", value: opts.loginEmail },
    { label: "Password", value: opts.password },
    { label: "Delegate Code", value: opts.delegateCode },
    ...(opts.committeeName ? [{ label: "Committee", value: opts.committeeName }] : []),
  ]
    .map(
      (row, i, arr) => `
  <tr>
    <td style="padding:14px 18px;border-bottom:${i < arr.length - 1 ? `1px solid ${faintBorder}` : "none"};">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
        <tr>
          <td style="font-family:${bodyFont};font-size:12px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:${muted};padding-bottom:4px;">${row.label}</td>
        </tr>
        <tr>
          <td style="font-family:${mono};font-size:14px;font-weight:500;color:${ink};word-break:break-all;">${escapeHtml(row.value)}</td>
        </tr>
      </table>
    </td>
  </tr>`
    )
    .join("")

  return `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${softFill};">
  <tr>
    <td align="center" style="padding:28px 16px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border:1px solid ${faintBorder};border-radius:8px;overflow:hidden;">
        <!-- Branding bar -->
        <tr>
          <td bgcolor="${red}" style="padding:14px 24px;text-align:center;font-family:${headline};font-weight:800;letter-spacing:2px;text-transform:uppercase;font-size:13px;color:#ffffff;">${escapeHtml(conference)}</td>
        </tr>
        <!-- Body -->
        <tr>
          <td style="padding:34px 40px;">
            <h1 style="margin:0 0 6px;font-family:${headline};font-weight:800;font-size:24px;line-height:1.25;color:${ink};letter-spacing:-0.01em;">YOUR DELEGATE ACCOUNT IS READY</h1>
            ${opts.conferenceSubtitle ? `<p style="margin:0 0 28px;font-family:${bodyFont};font-size:12px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:${muted};">${escapeHtml(opts.conferenceSubtitle)}</p>` : ""}
            <p style="margin:0 0 28px;font-family:${bodyFont};font-size:16px;line-height:1.6;color:${ink};">Hello Comrade ${escapeHtml(opts.name)}, your registration has been approved. Use these credentials to sign in to your delegate dashboard:</p>

            <!-- Credential box -->
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${softFill};border:1px solid ${faintBorder};border-radius:6px;margin-bottom:28px;">${credentialRows}
            </table>

            <!-- CTA -->
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px;">
              <tr>
                <td style="border-radius:4px;background:${red};">
                  <a href="${loginUrl}" style="display:block;font-family:${headline};font-weight:700;letter-spacing:1px;text-transform:uppercase;font-size:14px;color:#ffffff;text-decoration:none;padding:16px 24px;text-align:center;">SIGN IN TO YOUR DASHBOARD</a>
                </td>
              </tr>
            </table>

            <!-- Fallback link -->
            <p style="margin:0 0 28px;font-family:${bodyFont};font-size:13px;text-align:center;color:${muted};">
              If the button does not work, open this link in your browser.<br/>
              <a href="${loginUrl}" style="color:${red};word-break:break-all;">${loginUrl}</a>
            </p>

            <!-- Footer -->
            <hr style="border:none;border-top:1px solid ${faintBorder};margin:0 0 24px;"/>
            <p style="margin:0 0 6px;font-family:${bodyFont};font-size:12px;text-align:center;color:${muted};line-height:1.5;">Keep these credentials private. Change your password after first sign-in.</p>
            <p style="margin:0;font-family:${bodyFont};font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;text-align:center;color:${muted};opacity:0.7;">DYFI — ${escapeHtml(conference)}</p>
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>`
}

export async function sendCredentialEmail(opts: CredentialEmail): Promise<void> {
  const t = getTransport()
  await t.sendMail({
    from: `"${opts.conferenceTitle || "Conference"} <${process.env.GMAIL_USER}>"`,
    to: opts.to,
    subject: `${opts.conferenceTitle || "Conference"} — Your Delegate Credentials`,
    html: credentialHtml(opts),
  })
}