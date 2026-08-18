<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Done
- **Digital signature on check-in**: Delegates draw signature on canvas pad during QR check-in; stored as data URL in delegation member record
- **SignaturePad component**: `src/components/signature-pad.tsx` — touch/mouse canvas, clear button, returns data URL
- **Audit log system**: `src/lib/audit.ts` helper, wired into delegation creation, bulk import, check-in, committee formation, motions
- **Admin audit log page**: `/admin/audit-logs` — timeline view with action colors, user, details, IP, timestamp
- **Smart agenda planner**: Drag-and-drop reorder, auto-time recalculation, duration-based input, live progress tracking, start/end markers
- **Elections removed**: nominations API/model/page, `new_committee` stage, sabha-box refs all deleted; leadership election is a manual hand-raising process
- **No in-app voting**: Prameyam has no voting/polling UI — motions flow is draft → present → amend → pass/fail decided by presidium via raised hands (voting status + vote count fields removed from `Motion`/`Amendment` models)
- **QR codes removed from delegations admin**: no QR display/PDF/regenerate in admin; delegates use email+password login with their own Gmail; delegation check-in route `/checkin/delegation/[token]` still works for venue check-in
- **Bulk import (email+password)**: `POST /api/conferences/[id]/bulk-import` accepts CSV-derived JSON rows (`name,email,district,phone,organization,designation`); creates delegate users with their OWN Gmail as login (default password `dyfi@123`) + registrations + delegation members. UI on Delegations page with paste/CSV upload and column structure guidance
- **Agenda Control**: `stage-control` page drives agenda items live via `PUT /api/agenda/[id]` (`actualStartTime`/`actualEndTime`); delegate dashboard live/next logic reads actual times
- **Presidium page**: `/admin/conferences/[id]/presidium` (floor queue + speech timer + amendment triage), replaced command-center
- **Thrissur seed**: `scripts/seed-thrissur-conference.ts` — DYFI 16th State Conference (Thrissur, Aug 19-22 2026), 280 delegates with Gmail-style emails `<name>.<district>@gmail.com`, 41 agenda items, 4 motions, 5 conference committees. Re-runnable (deletes prior conference data first). Old Kochi conference kept.
- **Conference dashboard reorganized** into committee sections (Presidium, Credentials, Minutes, Prameyam, Upper House, Logistics)
- **Malayalam credential fields**: `src/lib/credential-form-fields.ts` defines 29 fields (5 Malayalam sections); `MALAYALAM_CREDENTIAL_FIELDS` stored on conference `credentialFormFields`. Kartika fallback font for Malayalam added to `globals.css` (`.font-malayalam`, `.credential-label`)
- **Tabbed credentials form**: `/conference/[slug]/credentials` rewritten as client-side tabbed form (activeSection state, section tabs/progress, GPS status, yesno/select/textarea/date/number/tel/checkbox rendering)
- **Live registration committee updates**: `src/lib/sse.ts` = `globalThis`-backed in-process SSE bus (`broadcast`/`subscribe`); `/api/sse?conferenceId=` streams; registration POST/PATCH/DELETE broadcast `registration_requests` events; registration-committee dashboard auto-reloads via `EventSource` (no page refresh)
- **Refresh-resilient registration**: submit stores tracking info in `localStorage` (`dyfi_registration_request`); after refresh shows tracking card instead of blank form; polls `GET /api/registration-requests/status?conferenceId=&email=&id=` (public, returns `found`/`status`/`createdAt`/`delegateCode`; ignores malformed ids)

## Models changed
- `Delegation.ts`: Added `digitalSignature` and `digitalSignTimestamp` to `IDelegationMember`
- `Motion.ts`: Removed `voting` status and `votesFor/votesAgainst/votesAbstain/voteTotal` fields
- `Amendment.ts`: Removed `floor_vote` status
- `Conference.ts`: `ICredentialFormField` widened (`number`/`tel`/`email`/`checkbox` types, `section`, `placeholder`)

## New files
- `src/components/signature-pad.tsx`
- `src/lib/audit.ts`
- `src/lib/sse.ts`
- `src/lib/credential-form-fields.ts`
- `src/app/(admin)/admin/audit-logs/page.tsx`
- `src/app/api/conferences/[id]/bulk-import/route.ts`
- `src/app/(admin)/admin/conferences/[id]/presidium/page.tsx`
- `src/app/(admin)/admin/conferences/[id]/registration-committee/page.tsx`
- `scripts/seed-thrissur-conference.ts`
- `scripts/seed-full-conference.ts`
- `scripts/migrate-credential-fields.ts` (sets Malayalam fields on existing conferences; re-runnable)
- `scripts/dev-clean.js` (clears `.next` before `npm run dev`)

## Conferences
- DYFI 16th Kerala State Conference (Thrissur): slug `dyfi-16th-kerala-state-conference`, id `6a83495c0af16c4e16b7c6e3`, accessCode `DYFI16TSR`, status `upcoming`, 280 delegates
- Old "DYFI Kerala State Conference 2026" (Kochi): id `6a82c32447035ff9550f843b`, status `live` (kept)
- Admin: `admin@dyfi.org` / `admin123`

## Commands
- `npm run dev` — start dev server (port 3000)
- `npm run dev:clean` — clear `.next` first, then dev (use when `npm run dev` panics with "failed to create junction point ... os error 80" — a stale Turbopack sandbox junction left after an abnormal shutdown; plain `cmd /c rmdir /s /q .next` also removes junctions PowerShell skips)
- `npm run build` — production build
- `npx tsx scripts/seed-thrissur-conference.ts` — Thrissur conference seed (re-runnable)
- `npx tsx scripts/seed-full-conference.ts` — full state conference seed
- `npx tsx scripts/seed.ts` — basic seed
- `npx tsx scripts/migrate-credential-fields.ts` — apply Malayalam credential fields to all conferences (re-runnable)
