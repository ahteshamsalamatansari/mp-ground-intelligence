# MP Ground Intelligence — Build & Operations Log

Chronological record of project scaffolding, data engineering, implementation milestones, and build verifications.  
Timezone: **IST (+05:30)**

---

## 2026-12-17

### `2026-12-17 11:23:16 – 11:24:31 IST` · Project Scaffolding
- **Action:** Scaffolded Next.js `16.5.3` + React `19.3.1` + Tailwind CSS `4.3.3` + TypeScript + ESLint project in `C:\Users\biz\Downloads\MP ground`.
- **Files Created:** `package.json`, `tsconfig.json`, `next.config.ts`, `eslint.config.mjs`, `.gitignore`, `AGENTS.md`, `README.md`, `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/globals.css`, `public/*`.
- **Repository:** Initialized Git repository on `master` (`0` npm audit vulnerabilities).

### `2026-12-17 11:26:17 – 11:27:30 IST` · Source Workbook Audit
- **Action:** Audited `Madhya Pradesh – Districts, Villages, Vidhan Sabha & Lok Sabha Seats (1).xlsx` across all 11 tabs (`Dashboard`, `Read me`, `Districts`, `Tehsils`, `Lok Sabha`, `Vidhan Sabha`, `Villages`, `Towns`, `Urban wards`, `Data checks`, `Sources`).
- **Verified Counts:**
  - `55` Districts (`0` blanks)
  - `445` Tehsils (`0` blanks)
  - `29` Lok Sabha seats (`General: 19`, `SC: 4`, `ST: 6`)
  - `230` Vidhan Sabha seats (`General: 148`, `SC: 35`, `ST: 47`)
  - `59,344` Village rows (`57,502` unique LGD village codes across `229` seats)
  - `413` Towns (`Municipal Corporation: 16`, `Municipality: 99`, `Town Panchayat: 298`)
  - `7,690` Urban wards
- **Documented Data Caveats:** `62 Raigaon (SC)` has `0` PRI villages in LGD; `24` seats lack LGD town wards; `1,842` villages appear under 2 seats; `83` towns differ between LGD ward and village lists; `6` villages sit outside their seat's primary district.

### `2026-12-17 12:30:49 – 12:35:28 IST` · Geo & Electoral Data Enrichment + Dependencies
- **Action:**
  - Inspected `neuratantraai.com` visual tokens (`#0D0D0D` obsidian background, `#0A0A0A` terminal sidebar, `#111111` card surfaces, `#FF8800` primary accent, `Syne` + `JetBrains Mono` typography).
  - Extracted `lat`/`lng` coordinates for all `230` Vidhan Sabha constituencies from Wikipedia coordinate metadata (fixing `#141 Bhojpur` MP coordinates to `23.115°N, 77.59528°E`) and validated `230 / 230` inside Madhya Pradesh bounds.
  - Enriched all `230` constituencies with 2023 election results (`winner`, `party`, `votes`, `pct`, `runner_up`, `margin`, `electorate_2023`, `est_turnout_pct_2023`), post-2023 mandate updates (`#2 Vijaypur`, `#123 Amarwara`, `#156 Budhni` -> sitting tally `BJP: 165`, `INC: 64`, `BAP: 1`), and 10 administrative divisions + Census 2011 district demographics.
  - Installed `@supabase/supabase-js` and `lucide-react`.
- **Files Created (`12:34:59 IST`):** `src/data/constituencies.json`, `src/data/districts.json`, `src/data/lok-sabha.json`.

### `2026-12-17 12:35:50 – 12:38:54 IST` · Hour 1: Supabase Schema & Dashboard Shell
- **Action:** Built database schema, seed script, Supabase clients with local-seed fallback, dark terminal app shell, and Glance/Scan/Drill Command Overview.
- **Files Created / Updated:**
  - `12:35:50 – 12:36:15 IST`: `.env.example`, `src/lib/supabase/client.ts`, `src/lib/supabase/server.ts`, `src/data/starter-ops.ts`, `scripts/seed-supabase.mjs`, `package.json` (`seed:supabase` script)
  - `12:36:44 – 12:38:31 IST`: `src/app/globals.css`, `src/app/layout.tsx`, `src/app/loading.tsx`, `src/components/shell/AppShell.tsx`, `src/components/shell/ModuleStub.tsx`, `src/components/dashboard/CommandOverview.tsx`, `src/app/page.tsx`, plus initial module routes (`/constituencies`, `/issues`, `/stories`, `/visits`, `/evidence`, `/pipeline`)
- **Verification (`12:38:54 IST`):** Switched route rendering to Next.js 16 `connection()` + `loading.tsx` for `cacheComponents: true` compatibility. `npx tsc --noEmit`, `npm run lint`, and `npm run build` exited with code `0` (`10/10` static/partial pages generated).

### `2026-12-17 12:39:57 – 12:42:29 IST` · Hour 2: Constituency Explorer & Profile Dossiers
- **Action:** Implemented full 230-seat search, multi-facet filtering, sorting, table/grid explorer, dedicated constituency dossiers, and research brief persistence.
- **Files Created / Updated:**
  - `12:40:17 – 12:40:24 IST`: `src/types/mp-intel.ts`, `src/lib/data/mp-repository.ts` (`getConstituencyProfile`), `src/app/api/constituencies/[no]/notes/route.ts`, `supabase/migrations/001_initial_schema.sql` (added `constituencies` update policy), `src/lib/constituency-utils.ts`
  - `12:41:01 – 12:41:44 IST`: `src/components/constituencies/ConstituencyExplorer.tsx`, `src/app/constituencies/page.tsx`, `src/app/constituencies/[no]/page.tsx`, `src/components/shell/AppShell.tsx` (top-bar search routing to `/constituencies/[no]`), `src/components/dashboard/CommandOverview.tsx` (deep link to full dossier)
  - `12:42:08 IST`: `src/components/constituencies/ConstituencyProfile.tsx` (using `useSyncExternalStore` for `localStorage` draft hydration + `PATCH /api/constituencies/[no]/notes`)
- **Verification (`12:42:29 IST`):** `npx tsc --noEmit`, `npm run lint`, and `npm run build` exited with code `0` (`11/11` pages compiled, including `/constituencies`, `/constituencies/[no]`, and `/api/constituencies/[no]/notes`).

### `2026-12-17 12:45:06 IST` · Logging Milestone
- **Action:** Created `log.md` capturing all completed Hour 1 & Hour 2 milestones with dates and timestamps prior to starting Hour 3 (`Issue Tracker`, `Story Finder`, and `Evidence Vault`).

### `2026-12-17 12:46:10 – 12:48:19 IST` · Hour 3: Issue Tracker, Story Finder & Evidence Vault
- **Action:** Implemented full CRUD operations, category/severity/status workflows, evidence cross-linking, and story-to-episode promotion across all three modules.
- **Files Created / Updated:**
  - `src/types/mp-intel.ts`, `src/data/starter-ops.ts` — Added `issue_id` / `story_id` cross-links on evidence items and `story_id` / `script_notes` on episodes.
  - `src/lib/ops-config.ts`, `src/app/api/ops/[entity]/route.ts`, `src/app/api/ops/[entity]/[id]/route.ts` — Unified parameterized CRUD REST endpoints (`POST`, `PATCH`, `DELETE`) supporting `issues`, `stories`, `evidence`, `visits`, and `episodes` across both Supabase and local mode.
  - `src/lib/hooks/useOpsCollection.ts`, `src/components/ops/ConstituencySelect.tsx` — Client collection hook backed by `useSyncExternalStore` + `localStorage` fallback when Supabase env vars are absent, plus 230-seat constituency selector.
  - `src/components/ops/IssueTrackerView.tsx`, `src/app/issues/page.tsx` — Issue Tracker with 8-category filter strip, severity/status filters, create/edit modal, inline status updates, delete, and inline "+ Attach Evidence" workflow.
  - `src/components/ops/StoryFinderView.tsx`, `src/app/stories/page.tsx` — Story Finder with editorial stage funnel (`Lead` → `Field Check` → `Confirmed` → `Greenlit`), evidence counts, full CRUD, and 1-click "Promote to Episode" action.
  - `src/components/ops/EvidenceVaultView.tsx`, `src/app/evidence/page.tsx` — Evidence Vault with type filters (`News`, `Document`, `Photo`, `Source`), issue/story linking, external source links, and full CRUD.
  - `src/components/shell/AppShell.tsx` — Updated sidebar roadmap (`H2 DONE`, `H3 ACTIVE`, `H4 NEXT`).
- **Verification (`12:48:19 IST`):** `npx tsc --noEmit`, `npm run lint`, and `npm run build` exited with code `0` (`11/11` pages + `/api/ops/[entity]` & `/api/ops/[entity]/[id]` routes compiled cleanly).

### `2026-12-17 12:49:04 – 12:50:32 IST` · Hour 4: Ground Visit Planner & Leaflet Map
- **Action:** Installed `leaflet` & `@types/leaflet` and built the interactive field operations map and visit/contact management module.
- **Files Created / Updated:**
  - `package.json`, `src/types/mp-intel.ts`, `src/app/globals.css` — Added Leaflet dependency, dark-mode Leaflet popup styling, and `notes` field on `GroundVisit`.
  - `src/components/visits/MPFieldMap.tsx` — Client-only Leaflet map with CartoDB Dark Matter tiles, toggleable 230-constituency pin layer (`+ Schedule Visit Here` popups), status-colored visit markers (`Planned`, `In Field`, `Completed`, `Cancelled`), and fly-to focus.
  - `src/components/visits/GroundVisitPlannerView.tsx`, `src/app/visits/page.tsx` — Full CRUD for visit dates, custom lat/lng coordinates, local fixer contacts (name, role, `tel:` phone link), objectives, and ground field notes.
  - `src/components/shell/AppShell.tsx` — Updated sidebar roadmap (`H3 DONE`, `H4 ACTIVE`, `H5 NEXT`).
- **Verification (`12:50:32 IST`):** `npx tsc --noEmit`, `npm run lint`, and `npm run build` exited with code `0` (`11/11` pages compiled cleanly).

### `2026-12-17 12:51:04 – 12:52:35 IST` · Hour 5: Episode Pipeline & AI Script Brief Generator
- **Action:** Implemented the 5-stage production Kanban board (`Research → Script → Shoot → Edit → Published`) and constituency-aware AI/data script outline generator.
- **Files Created / Updated:**
  - `src/app/api/ai/script-brief/route.ts` — Generates structured ground-documentary script outlines using OpenAI (`gpt-4o-mini` when `OPENAI_API_KEY` is configured) with a deterministic constituency data-brief fallback from verified LGD & 2023 election metrics.
  - `src/data/starter-ops.ts` — Added `story_id` cross-links and initial `script_notes` on starter episodes.
  - `src/components/pipeline/EpisodePipelineView.tsx`, `src/app/pipeline/page.tsx` — Drag-and-drop 5-stage Kanban board + list view, quick prev/next stage controls, assignee & search filters, story linking, full episode CRUD, and 1-click "Generate Script Brief".
  - `src/components/shell/AppShell.tsx` — Updated sidebar roadmap (`H4 DONE`, `H5 ACTIVE`).
- **Verification (`12:52:35 IST`):** `npx tsc --noEmit`, `npm run lint`, and `npm run build` exited with code `0` (`12/12` pages + `/api/ai/script-brief` compiled cleanly).

### `2026-12-17 12:52:54 – 12:54:38 IST` · Hour 6: Seed Pipeline, Verification & Deploy Prep
- **Action:** Finalized idempotent sample data seeding, added `/api/health`, documented setup & Vercel deployment in `README.md`, and ran full production build + live HTTP smoke tests.
- **Files Created / Updated:**
  - `src/data/starter-ops.json`, `src/data/starter-ops.ts`, `scripts/seed-supabase.mjs` — Shared starter operational dataset across app fallback and idempotent Supabase seeder (`districts`, `lok_sabha_seats`, `constituencies`, `issues`, `stories`, `ground_visits`, `evidence_items`, `episodes`).
  - `src/app/api/health/route.ts` — Health & dataset verification endpoint (`230` constituencies, `55` districts, `29` Lok Sabha seats).
  - `scripts/smoke-test.mjs`, `package.json` (`test:smoke` script) — End-to-end HTTP smoke suite verifying all 10 UI routes and API endpoints against `next start`.
  - `README.md`, `src/components/shell/AppShell.tsx` — Added deployment & Supabase instructions and marked `H1–H6` complete.
- **Verification (`12:54:14 – 12:54:38 IST`):**
  - `npx tsc --noEmit`, `npm run lint`, and `npm run build` exited with code `0` (`13/13` static/partial pages compiled).
  - Live production smoke test (`node scripts/smoke-test.mjs` against `next start -p 3099`): all 10 page routes (`/` through `/pipeline` + `/constituencies/1,62,230`) returned `200`, and `/api/health`, `/api/ai/script-brief`, `/api/ops/issues` (`POST`/`PATCH`/`DELETE`), and `/api/constituencies/1/notes` (`PATCH`) all passed.
- **Pending User Action:** Add Supabase credentials in `.env.local`, run `supabase/migrations/001_initial_schema.sql` + `npm run seed:supabase`, and deploy to Vercel.

### `2026-12-17 12:55:54 – 12:59:15 IST` · GitHub Push & Vercel Production Deployment
- **GitHub Repository:** `https://github.com/ahteshamsalamatansari/mp-ground-intelligence` (branch `main`, commit `b102a27` — 49 files).
- **Updated `.gitignore`:** Added `!.env.example` and excluded `*.xlsx`.
- **Vercel Production Deployment:**
  - Project: `ahteshams-projects-ed47e6cb/mp-ground-intelligence` (linked to GitHub repo)
  - Deployment ID: `dpl_CeDjkcc2kqkodf9n8mh1jP6yHceH` (`readyState: READY`)
  - Production URL: `https://mp-ground-intelligence.vercel.app`
- **Live Verification (`12:59:15 IST`):** `vercel curl /api/health --deployment https://mp-ground-intelligence.vercel.app` returned `{"status":"ok","app":"mp-ground-intelligence","supabaseConfigured":false,"openAiConfigured":false,"datasetCounts":{"constituencies":230,"districts":55,"lokSabhaSeats":29}}`.
- **Optional Next Step:** Add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `OPENAI_API_KEY` in Vercel Project Settings → Environment Variables when ready for live Supabase DB persistence.

### `2026-12-17 13:08:14 – 13:13:07 IST` · UI Overhaul: Real MP GeoJSON Maps & Motion Graphics
- **Action:** Downloaded and simplified official Madhya Pradesh GeoJSON boundaries, installed `motion`, and upgraded the entire UI with motion graphics, tactical map layers, and animated data visualizations.
- **Map Data & Assets:**
  - `public/geo/mp-districts.geojson` (`178 KB`, `52` district polygons from `udit-001/india-maps-data`)
  - `public/geo/mp-assembly.geojson` (`569 KB`, `226` Vidhan Sabha constituency polygons from `datta07/INDIAN-SHAPEFILES`)
  - `src/data/mp-map-paths.json` (`493 KB`, aspect-corrected SVG paths for instant zero-flash rendering)
- **Motion & Map Components:**
  - Installed `motion` (`motion/react`) and added glassmorphic card depth, ambient radial grid glow, animated radar sweep, and live telemetry ticker (`src/app/globals.css`, `src/components/ui/MotionPrimitives.tsx`).
  - `src/components/map/MPGeoMap.tsx` — Interactive GeoJSON MP map with 3 layer modes (`Mandate`, `SC/ST/GEN`, `Ground Ops`), radar sweep, zoom/reset/expand controls, pulsing active-ops beacons, animated hover dossier, plus `MPMiniSeatMap` locator for every constituency dossier.
  - Updated `src/components/shell/AppShell.tsx` (spring sidebar active pill, live ticker, route entrance transitions), `src/components/dashboard/CommandOverview.tsx` (animated KPI counters, animated party mandate bar, real GeoJSON map), `src/components/constituencies/ConstituencyProfile.tsx` (`MPMiniSeatMap` + animated vote bars), and `src/components/visits/MPFieldMap.tsx` (real GeoJSON assembly & district polygon overlays inside Leaflet).
- **Verification (`13:12:55 – 13:13:07 IST`):** `npx tsc --noEmit`, `npm run lint`, `npm run build`, and `node scripts/smoke-test.mjs` + GeoJSON static checks (`200`) all passed.

### `2026-12-17` · MP Ground Intelligence 2.0 — UI/UX redesign, theme system & motion
- **Theme system:** Light (default) / Dark / System via CSS-variable tokens (`src/styles/themes.css`, Tailwind token utilities in `globals.css`), no-flash inline script, `localStorage` persistence (`mpgi-theme`), animated sun/moon toggle (`src/components/theme/*`).
- **App shell:** moved into the root layout — collapsible sidebar (persisted, tooltips when collapsed, animated active indicator), breadcrumbs, Ctrl/⌘K command search (seats, MLAs, districts, pages), quick-create menu, mobile drawer, skip link, route transitions (`template.tsx`).
- **Modules redesigned:** Overview, Constituencies (table/cards/map), Issues (list + drag-and-drop board + detail view), Story Finder (story workspace), Evidence Vault (table/cards, link filter), Ground Visits (map/calendar/list), Episode Pipeline (animated Kanban). Shared UI kit in `src/components/ui/primitives.tsx`; delete actions now confirm first.
- **New modules:** `/districts`, `/reports`, `/settings`.
- **Data integrity fixes:** dashboard, explorer and dossier now read ops data through the same source as the module pages (browser storage in local mode), so counts agree after edits. Documented: 52 district polygons vs 55 LGD districts (Maihar, Mauganj, Pandhurna created 2023; 5 renamed districts mapped), 226 assembly polygons vs 230 seats (Indore-2…5 as points), 57,502 unique villages vs 59,344 seat-village rows (1,842 dual-seat villages).
- **Fixes:** Leaflet popups escaped user text (was raw HTML); CARTO tiles were watermarked "API KEY REQUIRED" → switched to OpenStreetMap tiles with a CSS dark filter.
- **Verification:** `npx tsc --noEmit`, `npm run lint`, `npm run build` (16/16 pages) and `node scripts/smoke-test.mjs` (updated + 5 new routes) all pass; browser-checked light/dark/system, persistence, create/drag/delete, maps and 390px mobile layouts.

### `2026-12-17` · Supabase connected (preview)
- **Project:** `mp-ground-intelligence` (`hxhkckxpyywxnlbhsjft`, ap-south-1 Mumbai) created via Supabase MCP.
- **Schema:** `supabase/migrations/001_initial_schema.sql` applied as migration `initial_schema` (8 tables, RLS enabled).
- **Seed:** 55 districts, 29 Lok Sabha seats, 230 constituencies + starter ops (5 issues, 3 stories, 3 visits, 3 evidence, 5 episodes) loaded from `src/data/*.json`, preserving evidence→issue/story and episode→story links. Temporary anon insert policies used for the load were dropped (verified 0 remain). Security advisor: no findings.
- **Vercel:** `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_ANON_KEY` (publishable key) set for Preview + Development only; Production untouched.
- **Verification:** local production build against Supabase — `/api/health` `supabaseConfigured: true`, pages show "Supabase live", smoke CRUD passed in `supabase` mode. Smoke test now restores the notes it writes.
- **Open risk:** MVP RLS policies let anyone with the public key read/write/delete ops rows. Hardening needs the service-role key server-side or auth.

## 2026-12-17 — Belt travel plan + Who's Who
- New `/travel`: plans a route over all 230 seats in 7 regional belts (Nimar, Malwa, Bhopal–Narmadapuram, Gwalior–Chambal, Bundelkhand, Vindhya, Mahakoshal), starting from base seat 180 Burhanpur. Route order is nearest-neighbour plus 2-opt. Distance is haversine × 1.3. Pace, start date, rest day and belt order are configurable. Each day can be pushed into Ground Visits, and the plan exports as CSV.
- New `/administration`: Governor, CM, Deputy CMs, Speaker, LoP, Chief Secretary, DGP, Council of Ministers with portfolios and seats, plus Collector, SP/CP and ZP CEO for all 55 districts with contacts and sources. Postings can be corrected per browser.
- District roster scraped from each `<district>.nic.in/en/whos-who/` on 2026-12-17. Portal names superseded by Oct 2026 transfer orders are replaced and annotated: collectors of Jabalpur and Mauganj; SPs of Harda, Narmadapuram and Panna. Districts the portal lacks were filled from reported orders.
- Data discrepancy (not changed): 17 seats in constituencies.json have lat/lng more than 30 km from their own boundary polygon (e.g. 90 Manpur, 85 Jaitpur, 103 Shahpura geocoded near Indore). The HQ coordinates for Shahdol, Umaria and Dindori in districts.json are also wrong. Routing uses polygon centres, and the Travel Plan page lists the affected seats.

## 2026-12-18 — Political history
- New `/history`: Chief Ministers since the 1956 reorganisation (with President's rule spells and the pre-1956 heads of Madhya Bharat, Vindhya Pradesh, Bhopal and old MP), a 230-seat index with a winners-over-time strip, and statewide seats won per general election 1957–2023.
- New `/history/[no]` (prerendered for all 230 seats): every MLA from 1951–52 to date, with by-elections, vote share and margin, the seat's name in each delimitation, repeat winners, and Chief Ministers who held the seat. Linked from the seat profile ("MLA history") and the Constituencies list and map panel.
- Data: `src/data/mla-history.json`, built by `node scripts/build-mla-history.mjs` from TCPD Lok Dhaba (ECI, 1962–2021), in-rolls/eci_results (2023 + 2024–26 by-elections), and Wikipedia (1957 table; 1951–52 rows). Seat links across delimitations are hand-reviewed in `scripts/history/seat-links.json`; every winner is cross-checked against the seat's Wikipedia article (`scripts/history/crosscheck-report.md`): 2,670 agree, 5 unresolved conflicts flagged in the UI, Wikipedia errors reviewed and noted (Chhindwara, Dhar, Bargi, Alot, Vidisha 2013).
- Statewide totals match published results for every year; 1957 totals use the ECI summary (the 1957 member table has duplicated rows and OCR errors, so 1957 seat rows are marked as from that table).
