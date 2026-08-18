# DYFI Conference App — QA, Performance & Security Test Plan

**Target:** Next.js 16 / MongoDB (Mongoose) conference platform — 1,000+ delegates, real-time committee dashboards (SSE), QR check-in, email automation.
**Goal:** Ship with confidence for ~1,000 concurrent users on day one, with no security incidents.

---

## 0. Top risks found in pre-audit (fix FIRST)

| # | Risk | Severity | Evidence |
|---|---|---|---|
| R1 | **Dependency vulnerabilities** — `npm audit` reports 9 (2 critical, 7 high) | Critical | `@auth/core` (next-auth beta): email homoglyph bypass, `getToken()` uncaught exception on malformed Bearer, OAuth state/PKCE cookie binding. `next` 16.2.10: middleware bypass, Server-Action DoS/SSRF, cache confusion. `nanoid` high |
| R2 | **SSE is single-process** — `src/lib/sse.ts` uses `globalThis` in-memory bus. On Vercel serverless each function instance is separate → broadcasts won't reach subscribers on other instances; state lost on cold start | Critical | `src/lib/sse.ts`, `src/app/api/sse/route.ts` |
| R3 | **Rate limiting is in-memory + only 1 endpoint** — `src/lib/rate-limit.ts` Map-based; useless across serverless instances; applied only to `POST /api/registration-requests` | High | `src/lib/rate-limit.ts` |
| R4 | **No input validation framework** — zero `zod` usage in API routes; bodies parsed with `await req.json()` and ad-hoc checks → NoSQL injection, mass-assignment, type-confusion risk | High | grep across `src/app/api` |
| R5 | **No security headers / middleware** — `next.config.ts` is empty, no `middleware.ts` → no CSP, HSTS, X-Frame-Options, X-Content-Type-Options | High | `next.config.ts` |
| R6 | **Public endpoints need review** — 11 of 48 routes lack a `require*` guard (some by design, some use `auth()` directly): `/api/sse`, `/api/checkin/delegation/[token]`, `/api/registration-requests/status`, `/api/public-conference`, `/api/public/conferences/[slug]` | Medium | route audit |
| R7 | **Gmail send limit** — 500/day from one account; bulk "Send Emails" for 1,000 delegates exceeds it | Medium | `src/lib/email.ts` |

Fix R1–R5 before or during load testing; they change the test results.

---

## 1. Test levels & tooling (to be installed)

| Level | Tool | Covers |
|---|---|---|
| Unit | **Vitest** + React Testing Library | utils, guards, email template, delegate-codes, audit, sse bus, rate-limit |
| Integration/API | **Vitest + mongodb-memory-server** | every `route.ts` against a real Mongoose model layer |
| E2E (UI) | **Playwright** (Chromium/Firefox/WebKit) | full user journeys incl. QR camera, signature canvas |
| Load/Perf | **k6** (locally + cloud) | 1,000-user scenarios, SSE, check-in burst |
| Security | **OWASP ZAP** automated scan + **manual pen tests** | OWASP Top 10, API fuzzing, authz matrix |
| CI | **GitHub Actions** | lint → typecheck → unit → integration → e2e on every PR |

Install commands:
```
npm i -D vitest @vitejs/plugin-react @testing-library/react @testing-library/jest-dom mongodb-memory-server playwright @playwright/test
```
(Add `"test": "vitest run"`, `"test:e2e": "playwright test"`, `"load": "k6 run"` to `package.json` scripts.)

---

## 2. Functional test matrix (E2E priority = where people actually act)

### Public / registration
- [ ] Conference landing renders from `/public-conference` and `/public/conferences/[slug]`
- [ ] Register: valid submit creates request; duplicate email blocked (unique index)
- [ ] Register: required fields (name/email/phone), email format validation, access-code gate
- [ ] Refresh-resilient tracker: submit → refresh → tracking card resumes via localStorage + status poll (`registration-requests/status`)
- [ ] Poll ignores malformed ids (confirmed in AGENTS)
- [ ] Registration requests appear live on committee dashboard via SSE (see R2)

### Registration committee (approval)
- [ ] Approve → delegate user + Registration + delegateCode created, quota respected
- [ ] Reject → status rejected, no user created
- [ ] Double-approve race → 409 (idempotent)
- [ ] Quota-full race → 409
- [ ] Approve → email auto-sends ("Hello Comrade {full name}" template), outbox → `sent`, audit entry
- [ ] Email failure → approval still succeeds, outbox stays `queued`, audit `credential_email_failed`, UI badge shows "share manually"

### Auth
- [ ] Delegate login (own Gmail + generated password)
- [ ] Admin / super-admin login; wrong password → clean error
- [ ] Session expiry → redirect to login; protected routes 401/403 for each role

### Delegate dashboard
- [ ] Dashboard sections per committee (Presidium, Credentials, Minutes, Prameyam, Upper House, Logistics)
- [ ] Agenda live/next logic from actual start/end times; progress bar
- [ ] Credentials tabbed form (Malayalam fields, GPS status, all 9 field types) saves + persists
- [ ] Digital signature pad on check-in: draws, clears, stores data URL, survives reload
- [ ] Profile view/edit

### Admin
- [ ] Bulk import (CSV paste/upload): user + registration + delegation member created; validation errors shown per row
- [ ] Credential Emails: generate → send → sent; retry failed
- [ ] Delegations: check-in flow, delegation token URL works
- [ ] Presidium: floor queue, speech timer, amendment triage
- [ ] Stage control: `PUT /api/agenda/[id]` updates actual times; dashboard reflects live/next
- [ ] Minutes CRUD, Motions draft→present→amend→resolve flow (no voting)
- [ ] Conference committees formation/dissolution; audit log entries for every action
- [ ] Audit-logs page: timeline renders with action colors/IP/actor
- [ ] Conference CRUD, admins management, notices (super-admin only)

### Cross-cutting
- [ ] Dark/light theme on key screens
- [ ] Mobile viewport (390px) for register, tracker, check-in, dashboard
- [ ] 404/error states, loading states, empty states on all lists

---

## 3. API / integration tests

- Spin each route against `mongodb-memory-server`; assert status + side effects.
- **AuthZ matrix (automated):** for every one of the 48 `src/app/api/**/route.ts`, run it as (a) anonymous, (b) delegate, (c) non-member admin, (d) conference admin, (e) super_admin, (f) wrong-conference admin → assert expected 401/403/200. The 37 guarded routes must pass; the 11 unguarded routes must be explicitly listed as intentionally public.
- **IDOR tests:** delegate A requests delegate B's profile/credentials/registration; admin of conference X requests conference Y resources → 403/404, never data leak.
- **Email:** unit-test `credentialHtml()` (escaping of `& < > "` in name/password), `sendCredentialEmail` with mocked transport; integration-test the approve hook marks outbox `sent`.
- **SSE:** subscribe before/after a broadcast; assert event delivery (same process).

---

## 4. Performance / load test plan (k6)

Test against a **staging deployment on Vercel** (Hobby plan limits apply — record them).

### Scenarios & targets (p95)
| Scenario | Concurrency | Expected target |
|---|---|---|
| S1 Register burst — all 1,000 delegates submit within a day; worst case 200 in 5 min | ramp to 200 VU | p95 < 3s, 0% 5xx, no duplicate users |
| S2 Login storm at conference start (morning of day 1) | 500 VU × 3 min | p95 < 2s |
| S3 Dashboard load (delegates refreshing) | 300 VU steady 10 min | p95 < 2.5s, memory/CPU stable |
| S4 SSE: 500 simultaneous live connections (committee dashboards) | 500 VU | connections stay open, events ≤ 5s |
| S5 Check-in burst at venue entry | 100 VU × 2 min | p95 < 1.5s, no dropped writes |
| S6 Bulk-import endpoint with 1,000 rows | 1–5 VU | completes < 60s (note: serverless function timeout!) |
| S7 Credential bulk email: 1,000 queued | sequential | > 500 fail → see R7 |

### What to monitor
- Vercel function execution time vs **Hobby limits** (10s default, 60s max; streaming/SSE capped)
- MongoDB connection pool, query times on `User`, `Registration`, `CredentialOutbox`, `AuditLog` with 1,000+ docs; add missing indexes
- Cold-start latency on first hit after idle
- Memory leaks on long-lived SSE (check-in page left open)

### Likely failures to prepare for
- **SSE across serverless instances (R2)** — connections may drop every ~60s on Hobby; events missed. Mitigations: (a) run committee dashboards against one long-running Node instance, (b) add Redis pub/sub backend, (c) add short-interval polling fallback on client. Decide before S4.
- **Function timeout** on bulk endpoints → split into chunked jobs or background worker.
- **Gmail 500/day (R7)** → stagger sends (250 morning / 250 evening), or add second Gmail, or move to SES (~$3/mo) for the bulk day.

---

## 5. Security test plan (OWASP Top 10 mapped)

### A01 Broken Access Control — highest priority
- Full authz matrix (see §3) — automated per route.
- IDOR sweep on all `[id]`, `[delegId]`, `[token]` params.
- Check-in token: entropy + expiry + reuse (`checkin/delegation/[token]`), and delegateCode predictability (`nextDelegateCode` sequence is guessable — confirm the QR/token layer, not the code, is the real credential).
- Super-admin endpoints (`notices`, `conferences` POST/DELETE) unreachable by non-super-admin.

### A02 Cryptographic failures
- Passwords hashed with bcrypt (cost 12) — verify everywhere; no plaintext `password` returned in responses (audit `registration-requests/[id]` and `credential-emails` GET which DO return passwords — restrict & log).
- QR/token secrets use `crypto.randomBytes`; JWT uses `NEXTAUTH_SECRET` — verify it's not the default in production (`.env.local` currently `dev-secret-change-in-production-yourself` — **must change before launch**).

### A03 Injection
- NoSQL injection tests: `?id[$ne]=` , `?email[$regex]=` , `$where` payloads on every query built from user input.
- Add `zod` schemas on all mutating routes (R4) — start with registration, bulk-import, credentials, motions.
- XSS: email template `escapeHtml` unit tests; any `dangerouslySetInnerHTML` — grep and remove; stored XSS via motions/minutes/names rendered in admin UI.

### A04–A06 Broken auth/session, security misconfig
- Session cookie flags (HttpOnly, Secure, SameSite), JWT lifetime.
- Add security headers via `next.config.ts` + `middleware.ts` (CSP, HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy) — closes R5.
- Disable debug/error stack exposure in production.

### A07–A09 injection-adjacent / logging
- Audit log completeness: creation, bulk-import, check-in, committees, motions (confirmed wired) — assert every critical action logged; IP capture via proxy headers.
- Secrets: confirm `.env*` gitignored (yes), never logged; scan repo for leaked keys.

### A10 SSRF / DoS / rate limiting
- Apply DB-backed rate limiter (MongoDB TTL collection or Redis) to: register, login, status poll, check-in, bulk-import, credential email sends (R3).
- Limit SSE connections per IP; cap SSE payload.
- SSRF: Next Server Actions rewrites advisories patched by Next upgrade (R1).

### Tooling
- **OWASP ZAP** (full scan + API fuzz) against staging; triage every alert.
- **Burp Suite** manual pass on register/approve/checkin/email.
- **`npm audit`** in CI with fail-on-vuln after fixing R1; consider `npm audit fix --force` only with build/test gate.
- **Secret scanning** (trufflehog / GitHub secret scanning) in CI.

### Pen-test checklist (manual, ~1–2 days)
1. Registration abuse (bot flood, duplicate-email races) — verify rate limit + unique index hold.
2. Privilege escalation: delegate→admin, admin→super_admin via crafted `role` in any update path.
3. Forged check-in token / replay of a used QR.
4. Access another delegate's credential email data via outbox/credentials endpoints.
5. Intercept & tamper SSE/status poll query params (conferenceId swap).
6. Malformed JSON, huge payloads, unicode/homoglyph emails at login (Auth.js CVE), CSRF on session-based routes.
7. File/bulk-import payload abuse (million-row CSV → DoS; formula injection in exported CSVs).

---

## 6. Reliability / concurrency tests

- Duplicate approve tap (double POST) → 409, single user created.
- Two admins approving the same district simultaneously → quota not exceeded (`countDocuments` race — verify index/lock).
- Same delegate registers twice → unique `(conference, email)` blocks.
- Email send interrupted (SMTP down) → outbox remains `queued`, no credential loss, retry idempotent.
- Check-in while another device checks in same delegate → no double-checkin.
- MongoDB down → API returns 500 with safe message, not stack traces.
- Client offline → registration survives via localStorage; SSE reconnect logic.

---

## 7. Test environments & data

| Env | Where | Data |
|---|---|---|
| Dev | localhost + local MongoDB | seed scripts (`seed-thrissur`, `seed-full`) |
| **Staging** | Vercel preview + separate MongoDB (Atlas free tier) | cloned fixtures (280-delegate Thrissur seed) + synthetic 1,000-user generator |
| Prod | Vercel prod + prod DB | real; smoke tests only, never destructive |

- Fixture generator script: creates 1,000 users/registrations/delegations + 100 waiting requests + outbox rows for email tests.
- Never run load/pen tests against production.

---

## 8. CI pipeline (GitHub Actions)

```
on: pull_request
  lint → typecheck → vitest unit/integration (memory-server) → playwright e2e (build+serve)
  npm audit (fail on high+) · secret scan
on: push to main
  deploy preview → run k6 smoke (10 VU) → full e2e suite
nightly / on release
  full k6 load suite vs staging → OWASP ZAP scan → report artifact
```

---

## 9. Execution order & timeline (suggested)

| Phase | Work | Est. |
|---|---|---|
| 1 | Fix R1 deps, R5 headers/middleware, R4 zod schemas, R7 send strategy, R3 rate limiter | 2–3 days |
| 2 | Resolve R2 SSE architecture decision (Redis/polling fallback) | 1–2 days |
| 3 | Set up Vitest + API authz matrix + email tests | 2 days |
| 4 | Playwright E2E suite (feature matrix §2) | 3–4 days |
| 5 | k6 scenarios S1–S7 + index tuning | 2 days |
| 6 | ZAP scan + manual pen checklist + fix findings | 3 days |
| 7 | Final: prod smoke, sign-off, rollback plan | 1 day |
| | **Total** | **~2.5 weeks** |

---

## 10. Ownership

- **Automation** (Vitest/Playwright/k6/CI): engineering (opencode/you).
- **Manual pen test**: independent reviewer + tools; ideally someone who didn't write the code.
- **Sign-off gates:** authz matrix green → load targets met → ZAP high/critical closed → prod smoke green.

---

## Appendix A — current codebase facts used for this plan
- 48 API routes; 37 guarded; 11 unprotected (listed in §3) — mostly public-by-design or `auth()`-checked.
- No test framework installed yet. No middleware. Empty `next.config.ts`.
- In-memory rate limiter on 1 endpoint only. No zod. `npm audit`: 9 vulns.
- SSE in-memory (`globalThis`) — single-instance only.
- Email: Gmail SMTP auto-send on approve + bulk send endpoint; 500/day ceiling.
- Passwords: bcrypt 12; delegate login = own Gmail; default password `dyfi@123` for bulk imports.
