# MP Ground Intelligence

Ground-level research, civic issue tracking, field visit planning, and episode production operations across **Madhya Pradesh's 230 Vidhan Sabha constituencies**, **55 districts**, and **29 Lok Sabha seats**.

## Modules

| Module | Route | Capabilities |
|---|---|---|
| **Command Overview** | `/` | Glance/Scan/Drill dashboard, 230-seat coordinate radar, sitting mandate split, 10-division filter matrix, LGD data alerts |
| **Constituency Explorer** | `/constituencies` | Multi-facet search & filtering (division, district, Lok Sabha, party, SC/ST/GEN, `<5k` battlegrounds, LGD alerts), sorting, table/grid views |
| **Constituency Dossiers** | `/constituencies/[no]` | 2023 election winner vs runner-up bars, sitting MLA, LGD tehsils/towns, district Census stats, editable Research Brief |
| **Issue Tracker** | `/issues` | Full CRUD across 8 civic categories (`Roads`, `Water`, `Education`, `Healthcare`, `Employment`, `Agriculture`, `Electricity`, `Governance`) + evidence attachments |
| **Story Finder** | `/stories` | Editorial leads workflow (`Lead → Field Check → Confirmed → Greenlit`) + 1-click promotion to Episode Pipeline |
| **Evidence Vault** | `/evidence` | Catalog `News`, `Document`, `Photo`, and `Source` records linked to constituencies, issues, and stories |
| **Ground Visit Planner** | `/visits` | Interactive Leaflet dark-mode map with all 230 constituency pins, scheduled visit markers, local fixer contacts, and field notes |
| **Episode Pipeline** | `/pipeline` | Drag-and-drop 5-stage Kanban (`Research → Script → Shoot → Edit → Published`) + OpenAI/data-driven script brief generator |

## Local Development

```bash
npm install
npm run dev
```

The app works out-of-the-box in **Local Seed Mode** (using the verified 230-constituency dataset in `src/data/*.json` with `localStorage` persistence for edits).

## Supabase Setup (Optional Live Database)

1. Copy `.env.example` to `.env.local` and fill in your Supabase project credentials:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
   SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
   OPENAI_API_KEY=your-openai-api-key
   ```
2. Run [supabase/migrations/001_initial_schema.sql](supabase/migrations/001_initial_schema.sql) in the Supabase SQL Editor.
3. Seed all 55 districts, 29 Lok Sabha seats, 230 constituencies, and starter ops records:
   ```bash
   npm run seed:supabase
   ```

## Verification & Health Check

- Type check, lint, and production build:
  ```bash
  npx tsc --noEmit && npm run lint && npm run build
  ```
- Health endpoint: `GET /api/health`

## Deploy on Vercel

1. Push this repository to GitHub/GitLab/Bitbucket (or run `npx vercel` locally).
2. Import the project in Vercel (framework preset: **Next.js**).
3. Add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and optionally `OPENAI_API_KEY` in **Project Settings → Environment Variables**.
4. Deploy — all pages and API routes (`/api/health`, `/api/ops/*`, `/api/ai/script-brief`, `/api/constituencies/[no]/notes`) are production-ready.
