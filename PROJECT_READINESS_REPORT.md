# HealthGuard project readiness

## Executive summary

**Local academic demo candidate. Hold public submission until an approved deployment and smoke test.** The public links still serve the previous revision. No commit, push, cloud configuration change, production write or deployment was performed. In particular, treat the old dataset API as public until the protected revision is verified. Keep all data synthetic.

The supplied working tree is a Next.js 16 App Router application using React, TypeScript, Tailwind, Leaflet and browser location APIs. Express 5 serves the API. PostgreSQL provides JSONB records, sessions and optional full-text disease matching. Hospitals can fall back to a bundled CSV. The intended hosts are Vercel, Render and Neon. Screening uses hand-weighted rules and optional text matching. No trained clinical prediction model was established. Uploaded records are inventory only and do not train the scorer.

## Findings and disposition

Counted 18 distinct findings, grouped by root cause. Three P0, eight P1 and five P2 findings were addressed in source. Two P1 release checks remain open. Severity reflects academic demo risk. Counts exclude individual dependency advisories and test-environment setup errors.

| Priority | Finding | Change or outstanding check |
|---|---|---|
| P0 | Dataset reads and writes lacked authorization | Require a server-verified admin session across all four routes. Registration cannot grant privileges. |
| P0 | SOS flows claimed real delivery and logged personal information | Local hold demo shows no dispatch. Next endpoints disclose simulation. Express records only a generic simulation. Automatic offline forwarding is disconnected. |
| P0 | Symptoms logged and full patient profiles retained in local storage | Removed these writes and logs. Only the last four contact digits are kept in tab storage for the demo. Legacy browser data is untouched. |
| P1 | Login and signup forms had no handlers | Added user signup, login, logout, admin check, salted scrypt hashes and one-hour opaque sessions. |
| P1 | Partial inserts and CSV parsing failures | Parse before a single atomic SQL insert. Validate UTF-8, BOM, leading blank lines, unique headers, row widths and quoting. |
| P1 | Unstable and invalid pagination | Retained positive integer checks, tightened syntax and overflow handling, added ID tie breakers and hospital pagination. |
| P1 | Booking and hospital alert screens implied real confirmations | Clearly marked previews, sample specialists and no contact. Removed static entries from normal search results and unsupported availability and rating claims on directory cards. |
| P1 | Clinic markers claimed oxygen supply and fallback phone numbers | Display clinic category, missing numbers and unverified availability. Enabled destination links. |
| P1 | Unrecognized inputs could receive low risk and text ranks appeared as clinical confidence | Return 422 on no match, remove fabricated confidence, identify educational scoring and provide rules-only mode when the diseases table is absent. |
| P1 | Floating navigation clipped or intercepted controls | Narrowed mobile controls and reserved scroll space. Reworked resource screen for narrow viewports. |
| P1 | Dependency advisories | Updated Next, React and lockfiles. Removed unused frontend packages. Final npm audits returned zero findings. |
| P1 | Live Neon schema and clinical source data unknown | **Open.** Check existing schema, permissions and provenance before release. The referenced disease source CSV is absent. |
| P1 | Hosted revision has not been replaced | **Open.** Verify the new release, access controls and public URLs after approval. |
| P2 | Broad CORS, no Helmet or rate limits, proxy assumptions | Production origin allowlist, development origins, security headers, no Express banner, rate limits and one trusted proxy hop on Render. |
| P2 | Weak search, file and payload validation | Bound input length, escape literal search patterns, use SQL parameters, apply file and expansion limits, return JSON errors. |
| P2 | Stale directory results, loading and error states | Ignore outdated searches, support additional API pages, show retries and refresh admin inventory after upload. |
| P2 | Placeholder settings, offline and sync claims | Linked account actions and removed unsupported homepage guarantees. |
| P2 | Legacy rebuild scripts could replace tables | Three scripts now require explicit local rebuild opt-in. Never run them during deployment or against valued data. |

## Verification

Used Node 24, npm 11, disposable PostgreSQL 19 and headless Chromium. No emergency calls, provider messages, real bookings or production uploads were made.

| Check | Evidence |
|---|---|
| Clean npm installs | Both lockfiles installed successfully with a writable cache. |
| TypeScript and production builds | Both no-emit checks passed. Backend tsc and frontend next build passed. Next generated 14 static pages including framework routes. |
| Lint | Root npm run lint passed under the existing project rules. Backend is excluded by the supplied lint configuration. |
| Dependency audits | Frontend initially reported 30 affected packages including 2 critical. Final frontend and backend npm audit each reported 0. This is not a security certification. |
| Backend integration | Node reported 8 passed including the parent suite, 0 failed, 0 skipped. Seven groups covered roles, CORS headers, signup, logout, CSV, forced SQL failure and rollback, search, pagination, hospitals, risk, simulated SOS, throttling and JSON errors. The logged hospital query failure was induced in a disposable schema to exercise CSV fallback. |
| Browser | Final run passed 8 groups with 0 failures. Home, signup and role checks, admin upload and summary, screening, masked SOS simulation, directory and appointment preview, map and route link, and ten mobile paths with navigation bounds at 390 × 844. No unhandled page exceptions were recorded. |
| Earlier public smoke checks | The frontend home and backend root returned 200. The old dataset summary returned JSON. Five pages initially rendered at two viewport sizes with background calls blocked. These checks predate the fixes. |

Initial installation failed with a non-writable cache and incomplete modules. A clean install corrected this. The first build used an unavailable font CSS path. The final build bundles Inter from its installed package. An initial browser click hit navigation and a subsequent appointment preview wait timed out. The appointment preview passed in a targeted rerun. These are historical failures, separated from final results.

**Skipped or limited** — No access to the original Git metadata, Neon, hosting settings, provider logs or source medical corpus. No testing of real clinical outcomes, real appointments, emergency dispatch, speech recognition, actual GPS accuracy, external map availability, real navigation or production writes. Chromium used synthetic location and Overpass fixtures and checked the directions URL without opening it. One mobile viewport is not full cross-device coverage. No coverage claim for every button or all validation branches.

## Security and limitations

Use only fictional identities, symptoms and contacts. Do not rely on this for treatment, diagnosis or emergencies. Call local emergency services directly. Specialist profiles, times and emergency actions are illustrative. Verify directory information independently. A normal signed-in user has public demo access only. Keep admin access private. The admin identity is reserved by server configuration. Configure it before signup is available.

Session tokens in sessionStorage are accessible to page scripts. Protect against XSS. No email verification, password recovery, MFA, shared multi-instance rate store or healthcare compliance assessment is provided. The single-instance limits are 120 API requests, 20 auth requests and 10 SOS requests per minute per IP. Confirm Render's actual proxy chain before relying on these limits. Map, geocoding and speech features can involve third parties. Prefer dummy typed input. CSV uploads accept arbitrary named columns and cannot detect a missing header if the first data row itself looks like valid column names. Limits include 10 MiB file size, 128 columns, 50,000 records and 24 MiB expanded JSON. Use small files on constrained hosts.

## Configuration and reproduction

| Scope | Variable names |
|---|---|
| Vercel build and local frontend | `NEXT_PUBLIC_API_URL` |
| Render backend | `DATABASE_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `NODE_ENV` |
| Platform or optional backend | `PORT`, `RENDER`, `BACKEND_PORT` |
| Local tests only | `TEST_DATABASE_URL`, `CHROMIUM` |
| Legacy scripts only, unnecessary for deployment | `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `MONGODB_URI`, `ALLOW_LOCAL_REBUILD` |

1. Use Node 24. At project root run `npm ci`, `npx tsc --noEmit`, `npm run lint`, `npm audit` and `npm run build`. Configure the public API origin before building. For browser tests use the loopback backend on port 5000 without a trailing slash.
2. In backend run `npm ci`, `npx tsc --noEmit`, `npm audit` and `npm run build`. For `npm test`, set TEST_DATABASE_URL to a fresh local PostgreSQL database on loopback with schema creation privileges. Tests create and remove only their randomly named schema.
3. For browser checks, load `tests/fixture.sql` once into a separate empty local database using psql. Set DATABASE_URL to that database, configure a dummy admin identity in the shell, and run `npm start` in backend in development mode. From the root run `npm start -- -H 127.0.0.1` in another terminal. Install Python Playwright and point CHROMIUM to Chromium. Run `python tests/browser.py` with the same dummy admin settings. This creates disposable demo rows. Never aim the test at a hosted database.

## Deployment after approval only

1. Extract alongside the original checkout. Compare with the working tree and preserve newer edits. Review `git status --short`, `git diff` and tracked sensitive paths before staging. Git status here returned no repository. A temporary Git ignore check matched root and backend environment files, both dependency directories and build directories. Prior tracked secrets and history cannot be certified. The archive omits Git metadata, environment files, dependencies and generated builds.
2. Confirm a Neon restore point and use a staging branch first. Use the TLS connection string in the backend secret store. Startup creates missing health_records, demo_users, demo_sessions and sos_signals tables. Check existing columns against backend/src, as CREATE IF NOT EXISTS does not migrate old schemas. Confirm hospitals and diseases with search_vector if using those datasets. An absent diseases table yields rules-only mode. Never load the test fixture into Neon. Do not run legacy import scripts.
3. After explicit approval for commit, push and deployment, release backend first. Coordinate automatic deploys before pushing. On Render choose the existing Node service, root `backend`, build `npm ci && npm run build`, start `npm start`, health path `/`. Configure production mode, database, reserved admin email and unique strong admin password of 12–128 characters. Use platform port and proxy settings. A root 200 alone does not test all schemas.
4. On Vercel choose the existing Next.js project at repository root. Set the public API origin to the Render service origin without a trailing slash or API suffix. Keep database and admin secrets exclusively on Render. Install with `npm ci`, build with `npm run build`, use the Next.js default output. Rebuild after public variable changes. Additional preview origins require explicit CORS review.
5. If the rollout fails, restrict access and review logs before restoring a known safe release. Avoid restoring anonymous dataset access. Preserve all database rows.

## Public acceptance checklist

- [ ] Verify https://healthcare-backend-cx2f.onrender.com/ and confirm anonymous dataset access returns 401 and ordinary users get 403.
- [ ] Verify https://ai-based-healthcare-pre-screening-a.vercel.app/ in a clean desktop and phone browser. Confirm the academic disclaimer, working navigation and no unexpected console failures.
- [ ] Check admin access and read-only inventory with dummy data. Perform uploads, forced failures and rate tests only in isolation.
- [ ] Check the screening mode, search, map location denial, details, demo labels, masked contact and logout. Never send a real alert or appointment.
- [ ] Verify the deployed revision and hosting logs before sharing the frontend URL. Do not share admin credentials.

## Files added or modified relative to the upload

```text
backend/package-lock.json
backend/package.json
backend/scripts/import_risk_data.js
backend/scripts/import_to_pg.js
backend/scripts/sync_datasets_v2.js
backend/src/db/index.ts
backend/src/db/sos.ts
backend/src/middleware/upload.ts
backend/src/middleware/validation.ts
backend/src/routes/auth.ts
backend/src/routes/dataset.ts
backend/src/routes/hospitals.ts
backend/src/routes/risk-analysis.ts
backend/src/routes/sos.ts
backend/src/server.ts
backend/tests/api.cjs
package-lock.json
package.json
src/app/(auth)/login/page.tsx
src/app/(auth)/signup/page.tsx
src/app/admin/page.tsx
src/app/api/sos-call/route.ts
src/app/api/sos/route.ts
src/app/appointments/[id]/page.tsx
src/app/appointments/page.tsx
src/app/globals.css
src/app/layout.tsx
src/app/page.tsx
src/app/resources/page.tsx
src/app/sos/page.tsx
src/app/triage/page.tsx
src/components/features/maps/OfflineMap.tsx
src/components/features/sos/SOSButton.tsx
src/components/features/triage/TriageForm.tsx
src/components/features/upload/DatasetList.tsx
src/components/features/upload/DatasetUpload.tsx
src/components/layout/BottomNav.tsx
src/components/layout/SettingsDrawer.tsx
src/lib/account.ts
src/lib/maps/overpass.ts
tests/browser.py
tests/fixture.sql
PROJECT_READINESS_REPORT.md
```
