const BASE = process.env.SMOKE_URL || "http://127.0.0.1:3099";

async function checkPage(path, expectedText) {
  const res = await fetch(`${BASE}${path}`);
  const html = await res.text();
  if (res.status !== 200) {
    throw new Error(`GET ${path} returned ${res.status}`);
  }
  if (expectedText && !html.includes(expectedText)) {
    throw new Error(`GET ${path} missing expected text: ${expectedText}`);
  }
  console.log(`PASS GET ${path} -> 200`);
}

async function main() {
  // 1. Page routes
  await checkPage("/", "Overview");
  await checkPage("/constituencies", "Constituencies");
  await checkPage("/constituencies/1", "Sheopur");
  await checkPage("/constituencies/62", "Raigaon");
  await checkPage("/constituencies/230", "Jawad");
  await checkPage("/issues", "Issues Tracker");
  await checkPage("/stories", "Story Finder");
  await checkPage("/evidence", "Evidence Vault");
  await checkPage("/visits", "Ground Visits");
  await checkPage("/pipeline", "Episode Pipeline");
  await checkPage("/districts", "Districts");
  await checkPage("/districts?d=Sheopur", "Sheopur");
  await checkPage("/reports", "Reports &amp; Analytics");
  await checkPage("/settings", "Settings");
  await checkPage("/travel", "Belt Travel Plan");
  await checkPage("/administration", "Who&#x27;s Who");
  await checkPage("/administration?d=Burhanpur", "Who&#x27;s Who");
  await checkPage("/history", "Political history");
  await checkPage("/history/156", "Shivraj Singh Chouhan");
  await checkPage("/history/1", "Sheopur");
  await checkPage("/history/230", "Jawad");
  await checkPage("/issues?new=1", "Issues Tracker");

  // 2. Health API
  const healthRes = await fetch(`${BASE}/api/health`);
  const health = await healthRes.json();
  if (healthRes.status !== 200 || health.datasetCounts?.constituencies !== 230) {
    throw new Error(`Health check failed: ${JSON.stringify(health)}`);
  }
  console.log("PASS GET /api/health ->", JSON.stringify(health));

  // 3. AI Script Brief API (data fallback mode)
  const aiRes = await fetch(`${BASE}/api/ai/script-brief`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      constituency_no: 1,
      title: "Smoke Test Sheopur",
      issues: ["Roads: Kuno corridor"],
    }),
  });
  const aiJson = await aiRes.json();
  if (aiRes.status !== 200 || !aiJson.outline?.includes("Sheopur")) {
    throw new Error(`Script brief API failed: ${JSON.stringify(aiJson)}`);
  }
  console.log(`PASS POST /api/ai/script-brief -> provider=${aiJson.provider}`);

  // 4. Unified Ops CRUD API (POST -> PATCH -> DELETE)
  const createRes = await fetch(`${BASE}/api/ops/issues`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      constituency_no: 1,
      title: "Smoke Test Issue",
      category: "Roads",
      severity: "High",
      status: "Open",
    }),
  });
  const created = await createRes.json();
  if (createRes.status !== 200 || !created.item?.id) {
    throw new Error(`Ops POST failed: ${JSON.stringify(created)}`);
  }
  const id = created.item.id;

  const patchRes = await fetch(`${BASE}/api/ops/issues/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status: "Verified" }),
  });
  if (patchRes.status !== 200) {
    throw new Error(`Ops PATCH failed: ${patchRes.status}`);
  }

  const delRes = await fetch(`${BASE}/api/ops/issues/${id}`, {
    method: "DELETE",
  });
  if (delRes.status !== 200) {
    throw new Error(`Ops DELETE failed: ${delRes.status}`);
  }
  console.log(`PASS CRUD /api/ops/issues (${created.mode})`);

  // 5. Notes PATCH API
  const notesRes = await fetch(`${BASE}/api/constituencies/1/notes`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ research_notes: "Smoke test note" }),
  });
  if (notesRes.status !== 200) {
    throw new Error(`Notes PATCH failed: ${notesRes.status}`);
  }
  // Restore the note so the smoke test leaves no data behind (matters when Supabase is live).
  await fetch(`${BASE}/api/constituencies/1/notes`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ research_notes: "" }),
  });
  console.log("PASS PATCH /api/constituencies/1/notes");

  console.log("ALL SMOKE TESTS PASSED!");
}

main().catch((err) => {
  console.error("SMOKE TEST FAILED:", err);
  process.exit(1);
});
