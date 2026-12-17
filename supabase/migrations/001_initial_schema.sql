-- MP Ground Intelligence - Initial Supabase Schema
-- Covers all 6 core modules across Madhya Pradesh's 230 Vidhan Sabha constituencies

create extension if not exists "pgcrypto";

-- 1. Districts (55 rows)
create table if not exists public.districts (
  name text primary key,
  lgd_code integer unique not null,
  census_2011_code text not null,
  code text,
  headquarters text,
  division text,
  tehsils_count integer not null default 0,
  villages_count integer not null default 0,
  inhabited_villages_count integer not null default 0,
  area_sq_km integer,
  population_2011 integer,
  density_per_sq_km integer,
  lat double precision,
  lng double precision,
  vidhan_sabha_seats_text text,
  lok_sabha_seats_text text,
  created_at timestamptz not null default now()
);

-- 2. Lok Sabha Seats (29 rows)
create table if not exists public.lok_sabha_seats (
  no integer primary key,
  name text not null,
  reserved_for text not null check (reserved_for in ('General', 'SC', 'ST')),
  vidhan_sabha_seats_text text not null,
  vidhan_sabha_count integer not null,
  villages_count integer not null default 0,
  districts_text text not null,
  created_at timestamptz not null default now()
);

-- 3. Vidhan Sabha Constituencies (230 rows)
create table if not exists public.constituencies (
  no integer primary key check (no between 1 and 230),
  name text not null,
  reserved_for text not null check (reserved_for in ('General', 'SC', 'ST')),
  primary_district text not null,
  districts text[] not null default '{}',
  division text,
  lok_sabha_no integer not null references public.lok_sabha_seats(no),
  lok_sabha_name text not null,
  villages_count integer not null default 0,
  urban_wards_count integer not null default 0,
  tehsils_covered text,
  towns_covered text,
  data_check text,
  lat double precision not null,
  lng double precision not null,
  electorate_2023 integer,
  est_turnout_pct_2023 numeric(5, 2),
  current_mla text not null,
  current_party text not null,
  winner_2023 text not null,
  winner_party_2023 text not null,
  winner_votes_2023 integer,
  winner_pct_2023 numeric(5, 2),
  runner_up_2023 text,
  runner_up_party_2023 text,
  runner_up_votes_2023 integer,
  runner_up_pct_2023 numeric(5, 2),
  margin_2023 integer,
  by_election_note text,
  district_population_2011 integer,
  district_area_sq_km integer,
  district_density_per_sq_km integer,
  research_notes text default '',
  updated_at timestamptz not null default now()
);

create index if not exists idx_constituencies_district on public.constituencies (primary_district);
create index if not exists idx_constituencies_division on public.constituencies (division);
create index if not exists idx_constituencies_party on public.constituencies (current_party);
create index if not exists idx_constituencies_ls on public.constituencies (lok_sabha_no);

-- 4. Issue Tracker
create table if not exists public.issues (
  id uuid primary key default gen_random_uuid(),
  constituency_no integer not null references public.constituencies(no) on delete cascade,
  title text not null,
  category text not null check (category in ('Roads', 'Water', 'Education', 'Healthcare', 'Employment', 'Agriculture', 'Electricity', 'Governance')),
  severity text not null default 'Medium' check (severity in ('Low', 'Medium', 'High', 'Critical')),
  status text not null default 'Open' check (status in ('Open', 'Investigating', 'Verified', 'Resolved')),
  location_label text not null default '',
  summary text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_issues_constituency on public.issues (constituency_no);
create index if not exists idx_issues_category on public.issues (category);

-- 5. Story Finder
create table if not exists public.stories (
  id uuid primary key default gen_random_uuid(),
  constituency_no integer not null references public.constituencies(no) on delete cascade,
  title text not null,
  angle text not null default '',
  source_contact text not null default '',
  priority text not null default 'Normal' check (priority in ('Normal', 'High', 'Urgent')),
  status text not null default 'Lead' check (status in ('Lead', 'Field Check', 'Confirmed', 'Greenlit')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_stories_constituency on public.stories (constituency_no);

-- 6. Ground Visit Planner
create table if not exists public.ground_visits (
  id uuid primary key default gen_random_uuid(),
  constituency_no integer not null references public.constituencies(no) on delete cascade,
  visit_date date not null,
  location_name text not null,
  lat double precision,
  lng double precision,
  contact_name text not null default '',
  contact_role text not null default '',
  contact_phone text not null default '',
  objective text not null default '',
  notes text not null default '',
  status text not null default 'Planned' check (status in ('Planned', 'In Field', 'Completed', 'Cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_visits_constituency on public.ground_visits (constituency_no);
create index if not exists idx_visits_date on public.ground_visits (visit_date);

-- 7. Evidence Vault
create table if not exists public.evidence_items (
  id uuid primary key default gen_random_uuid(),
  constituency_no integer not null references public.constituencies(no) on delete cascade,
  issue_id uuid references public.issues(id) on delete set null,
  story_id uuid references public.stories(id) on delete set null,
  title text not null,
  evidence_type text not null check (evidence_type in ('News', 'Document', 'Photo', 'Source')),
  source_url text not null default '',
  notes text not null default '',
  captured_at timestamptz not null default now()
);

create index if not exists idx_evidence_constituency on public.evidence_items (constituency_no);

-- 8. Episode Pipeline
create table if not exists public.episodes (
  id uuid primary key default gen_random_uuid(),
  constituency_no integer not null references public.constituencies(no) on delete cascade,
  story_id uuid references public.stories(id) on delete set null,
  title text not null,
  stage text not null default 'Research' check (stage in ('Research', 'Script', 'Shoot', 'Edit', 'Published')),
  assignee text not null default 'Field Desk',
  script_notes text not null default '',
  target_publish_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_episodes_stage on public.episodes (stage);
create index if not exists idx_episodes_constituency on public.episodes (constituency_no);

-- Enable Row Level Security (open read/write policies for single-workspace MVP; tighten with auth later)
alter table public.districts enable row level security;
alter table public.lok_sabha_seats enable row level security;
alter table public.constituencies enable row level security;
alter table public.issues enable row level security;
alter table public.stories enable row level security;
alter table public.ground_visits enable row level security;
alter table public.evidence_items enable row level security;
alter table public.episodes enable row level security;

create policy "MVP public read districts" on public.districts for select using (true);
create policy "MVP public read lok_sabha_seats" on public.lok_sabha_seats for select using (true);
create policy "MVP public read constituencies" on public.constituencies for select using (true);
create policy "MVP public update constituencies" on public.constituencies for update using (true) with check (true);
create policy "MVP public all issues" on public.issues for all using (true) with check (true);
create policy "MVP public all stories" on public.stories for all using (true) with check (true);
create policy "MVP public all visits" on public.ground_visits for all using (true) with check (true);
create policy "MVP public all evidence" on public.evidence_items for all using (true) with check (true);
create policy "MVP public all episodes" on public.episodes for all using (true) with check (true);
