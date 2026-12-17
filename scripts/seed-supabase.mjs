import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!url || !key) {
  console.error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment."
  );
  process.exit(1);
}

const supabase = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});

function readJson(relPath) {
  return JSON.parse(
    fs.readFileSync(path.join(process.cwd(), relPath), "utf8")
  );
}

async function seedIfEmpty(table, rows) {
  const { count, error: countErr } = await supabase
    .from(table)
    .select("*", { count: "exact", head: true });
  if (countErr) throw countErr;
  if ((count ?? 0) > 0) {
    console.log(`Skipping ${table}: already contains ${count} rows.`);
    return;
  }
  const { error } = await supabase.from(table).insert(rows);
  if (error) throw error;
  console.log(`Seeded ${rows.length} rows into ${table}.`);
}

async function main() {
  const districts = readJson("src/data/districts.json");
  const lokSabha = readJson("src/data/lok-sabha.json");
  const constituencies = readJson("src/data/constituencies.json");
  const starterOps = readJson("src/data/starter-ops.json");

  console.log(`Upserting ${districts.length} districts...`);
  const { error: dErr } = await supabase
    .from("districts")
    .upsert(districts, { onConflict: "name" });
  if (dErr) throw dErr;

  console.log(`Upserting ${lokSabha.length} Lok Sabha seats...`);
  const { error: lsErr } = await supabase
    .from("lok_sabha_seats")
    .upsert(lokSabha, { onConflict: "no" });
  if (lsErr) throw lsErr;

  console.log(`Upserting ${constituencies.length} Vidhan Sabha constituencies...`);
  const { error: cErr } = await supabase
    .from("constituencies")
    .upsert(constituencies, { onConflict: "no" });
  if (cErr) throw cErr;

  await seedIfEmpty(
    "issues",
    starterOps.issues.map((item) => ({
      constituency_no: item.constituency_no,
      title: item.title,
      category: item.category,
      severity: item.severity,
      status: item.status,
      location_label: item.location_label,
      summary: item.summary,
    }))
  );

  await seedIfEmpty(
    "stories",
    starterOps.stories.map((item) => ({
      constituency_no: item.constituency_no,
      title: item.title,
      angle: item.angle,
      source_contact: item.source_contact,
      priority: item.priority,
      status: item.status,
    }))
  );

  await seedIfEmpty(
    "ground_visits",
    starterOps.visits.map((item) => ({
      constituency_no: item.constituency_no,
      visit_date: item.visit_date,
      location_name: item.location_name,
      lat: item.lat,
      lng: item.lng,
      contact_name: item.contact_name,
      contact_role: item.contact_role,
      contact_phone: item.contact_phone,
      objective: item.objective,
      status: item.status,
    }))
  );

  await seedIfEmpty(
    "evidence_items",
    starterOps.evidence.map((item) => ({
      constituency_no: item.constituency_no,
      title: item.title,
      evidence_type: item.evidence_type,
      source_url: item.source_url,
      notes: item.notes,
    }))
  );

  await seedIfEmpty(
    "episodes",
    starterOps.episodes.map((item) => ({
      constituency_no: item.constituency_no,
      title: item.title,
      stage: item.stage,
      assignee: item.assignee,
      script_notes: item.script_notes,
      target_publish_date: item.target_publish_date,
    }))
  );

  console.log("All Supabase tables seeded!");
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
