// Builds src/data/mla-history.json: every MLA elected from each of today's 230
// Madhya Pradesh assembly seats, 1957 to date, plus statewide party tallies.
//
// Sources (downloaded to .cache/history, re-used on later runs):
//   - TCPD Lok Dhaba archive (ECI results), MP assembly 1962-2021 incl. by-elections
//     https://github.com/tcpd/tcpd-ld-data-archive
//   - in-rolls/eci_results, ECI results in TCPD layout: 2023 general + 2024-26 by-elections
//     https://github.com/in-rolls/eci_results
//   - Wikipedia "1957 Madhya Pradesh Legislative Assembly election" (1957 is not in TCPD)
//   - Wikipedia seat articles, used only to cross-check winners year by year
//
// Linking rules live in scripts/history/seat-links.json. The cross-check report is
// written to scripts/history/crosscheck-report.md.
//
// Usage: node scripts/build-mla-history.mjs [--refresh]

import { mkdir, readFile, writeFile, access } from "node:fs/promises";
import { gunzipSync } from "node:zlib";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CACHE = path.join(ROOT, ".cache", "history");
const REFRESH = process.argv.includes("--refresh");
const UA = "Mozilla/5.0 (compatible; mp-ground-history-build/1.0)";

const SRC = {
  tcpd: "https://raw.githubusercontent.com/tcpd/tcpd-ld-data-archive/main/downloads/Madhya_Pradesh/Madhya_Pradesh_AE.csv.gz",
  ae2023: "https://raw.githubusercontent.com/in-rolls/eci_results/main/data/release/AE_2023_2026.csv.gz",
  bye2022: "https://raw.githubusercontent.com/in-rolls/eci_results/main/data/release/AE_byelections_2022_2026.csv.gz",
};
const WP_1957 = "1957 Madhya Pradesh Legislative Assembly election";

/* ---------------- download + cache ---------------- */

async function exists(p) {
  try {
    await access(p);
    return true;
  } catch {
    return false;
  }
}

async function cached(name, loader) {
  const file = path.join(CACHE, name);
  if (!REFRESH && (await exists(file))) return readFile(file);
  const buf = await loader();
  await writeFile(file, buf);
  return buf;
}

async function fetchBuf(url) {
  for (let attempt = 0; attempt < 6; attempt++) {
    const res = await fetch(url, { headers: { "User-Agent": UA } });
    if (res.ok) return Buffer.from(await res.arrayBuffer());
    if (res.status === 429 || res.status >= 500) {
      await new Promise((r) => setTimeout(r, 15000 * (attempt + 1)));
      continue;
    }
    throw new Error(`${res.status} for ${url}`);
  }
  throw new Error(`gave up on ${url}`);
}

async function wikiApi(params) {
  const u = `https://en.wikipedia.org/w/api.php?${new URLSearchParams({ ...params, format: "json", formatversion: "2" })}`;
  return JSON.parse((await fetchBuf(u)).toString("utf8"));
}

/** Wikitext for many titles, 50 per request. Returns {requestedTitle: {title, text, revid}}. */
async function wikiPages(titles) {
  const out = {};
  for (let i = 0; i < titles.length; i += 50) {
    const chunk = titles.slice(i, i + 50);
    const d = await wikiApi({
      action: "query",
      prop: "revisions",
      rvprop: "content|ids",
      rvslots: "main",
      redirects: "1",
      titles: chunk.join("|"),
    });
    const norm = Object.fromEntries((d.query.normalized ?? []).map((x) => [x.from, x.to]));
    const red = Object.fromEntries((d.query.redirects ?? []).map((x) => [x.from, x.to]));
    const pages = Object.fromEntries(d.query.pages.map((p) => [p.title, p]));
    for (const t of chunk) {
      const t2 = norm[t] ?? t;
      const p = pages[red[t2] ?? t2];
      if (p?.revisions) {
        out[t] = { title: p.title, text: p.revisions[0].slots.main.content, revid: p.revisions[0].revid };
      }
    }
    await new Promise((r) => setTimeout(r, 2000));
  }
  return out;
}

/* ---------------- CSV ---------------- */

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else q = false;
      } else field += ch;
    } else if (ch === '"') q = true;
    else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += ch;
  }
  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }
  const [head, ...body] = rows;
  return body.filter((r) => r.length === head.length).map((r) => Object.fromEntries(head.map((h, i) => [h, r[i]])));
}

/** A finite number from a CSV cell, or undefined. */
const num = (v, f = (x) => x) => {
  const x = Number(v);
  return v !== "" && v != null && Number.isFinite(x) ? f(x) : undefined;
};

/* ---------------- names ---------------- */

const base = (s) =>
  s
    .toUpperCase()
    .replace(/\(.*?\)/g, "")
    .replace(/[^A-Z0-9]/g, "");

const SMALL = new Set(["alias", "urf", "and", "of"]);
function titleCase(raw) {
  const s = raw.replace(/\s+/g, " ").trim();
  if (s !== s.toUpperCase()) return s; // already mixed case: keep the source's spelling
  return s
    .toLowerCase()
    .split(" ")
    .map((w, i) => {
      if (i > 0 && SMALL.has(w)) return w;
      return w.replace(/(^|[.(\-'])([a-z])/g, (_m, p, c) => p + c.toUpperCase());
    })
    .join(" ")
    .replace(/\bDr\b(?!\.)/g, "Dr.");
}

const TITLES = /\b(dr|shri|shree|smt|sushri|kumari|km|kunwar|kr|thakur|pandit|pt|raja|rani|sardar|alias|urf|s\/o|w\/o|d\/o|adv)\b\.?/g;
const tokens = (s) =>
  s
    .toLowerCase()
    .replace(/"[^"]*"|\([^)]*\)/g, " ")
    .replace(TITLES, " ")
    .replace(/\b(mohd|md|mohmmad|mohammed)\b\.?/g, "mohammad")
    .replace(/[^a-z ]/g, " ")
    .split(/\s+/)
    .filter(Boolean);

function ratio(a, b) {
  // Ratcliff-Obershelp similarity, as Python's difflib
  if (!a.length && !b.length) return 1;
  const match = (s1, s2) => {
    if (!s1 || !s2) return 0;
    let best = 0,
      i1 = 0,
      i2 = 0;
    for (let i = 0; i < s1.length; i++)
      for (let j = 0; j < s2.length; j++) {
        let k = 0;
        while (s1[i + k] && s1[i + k] === s2[j + k]) k++;
        if (k > best) {
          best = k;
          i1 = i;
          i2 = j;
        }
      }
    if (!best) return 0;
    return best + match(s1.slice(0, i1), s2.slice(0, i2)) + match(s1.slice(i1 + best), s2.slice(i2 + best));
  };
  return (2 * match(a, b)) / (a.length + b.length);
}

/** Collapses common Hindi-to-Latin transliteration variants (v/w/b, ee/i, sh/s, doubled letters). */
const phon = (w) =>
  w
    .replace(/ksh/g, "x")
    .replace(/[wb]/g, "v")
    .replace(/ee|ii|y/g, "i")
    .replace(/oo|ou/g, "u")
    .replace(/aa/g, "a")
    .replace(/([a-z])h/g, "$1")
    .replace(/z/g, "j")
    .replace(/q/g, "k")
    .replace(/(.)\1+/g, "$1")
    .replace(/a$/, "");

const COMMON = new Set(["singh", "kumar", "lal", "ram", "prasad", "devi", "bai", "patel", "sharma", "verma", "yadav", "jain", "shukla", "mishra", "khan", "chand", "das", "nath", "rao", "bhai", "thakur", "tiwari", "dubey", "pandey", "gupta", "choudhary", "chaudhary", "rajput", "lodhi", "ahirwar", "kushwah", "mohammad"]);

/** Person-name similarity tolerant of initials, word order and transliteration. */
function personSim(a, b) {
  const ta = tokens(a);
  const tb = tokens(b);
  if (!ta.length || !tb.length) return 0;
  const pa = ta.map(phon);
  const pb = tb.map(phon);
  // a distinctive (non-surname) word in common: "Bundela Yaadvender Singh" / "Yadvendra Singh"
  if (ta.some((w, i) => w.length >= 5 && !COMMON.has(w) && pb.some((x) => x.length >= 4 && ratio(pa[i], x) >= 0.85))) return 0.78;
  // whole name, spacing and transliteration ignored: "Bittal Bhai" / "Vitthalbhai"
  const jpa = pa.join("");
  const jpb = pb.join("");
  if (ratio(jpa, jpb) >= 0.8 || (jpa.length >= 6 && jpb.startsWith(jpa)) || (jpb.length >= 6 && jpa.startsWith(jpb))) return 0.8;
  return personSimBasic(a, b);
}

function personSimBasic(a, b) {
  const ta = tokens(a);
  const tb = tokens(b);
  if (!ta.length || !tb.length) return 0;
  let s = ratio([...ta].sort().join(" "), [...tb].sort().join(" "));
  const A = new Set(ta);
  const B = new Set(tb);
  const sub = [...A].every((x) => B.has(x)) || [...B].every((x) => A.has(x));
  if (sub) s = Math.max(s, 0.85);
  // spacing differences: "Umadevi Khateek" / "Uma Devi Khatik", "Raghavji" / "Raghav Ji"
  const ja = ta.join("");
  const jb = tb.join("");
  if (ratio(ja, jb) >= 0.8) s = Math.max(s, 0.82);
  // same given name, different surname or patronymic: "Rahul Singh" / "Rahul Lodhi",
  // "Mani Bhai Jaber Bhai" / "Manibhai J. Patel" (ECI often records the father's name)
  const f1 = ta[0];
  const f2 = tb[0];
  if ((f1.length >= 4 && f2.length >= 4 && ratio(f1, f2) >= 0.85) || (f2.length >= 5 && ja.startsWith(f2)) || (f1.length >= 5 && jb.startsWith(f1)))
    s = Math.max(s, 0.75);
  // initials: "M. Singh" / "Mangal Singh Raghuwanshi", "P. Ram" / "Parashuram Sahu"
  const [short, long] = ta.length && ta.some((w) => w.length === 1) ? [ta, tb] : [tb, ta];
  if (short.some((w) => w.length === 1)) {
    const inits = short.filter((w) => w.length === 1);
    const words = short.filter((w) => w.length > 1);
    const initOk = inits.every((ch, i) => long[i]?.[0] === ch) || long[0]?.[0] === inits[0];
    const wordsOk = words.every((w) => long.some((l) => l.includes(w) || ratio(l, w) >= 0.75));
    if (initOk && wordsOk) s = Math.max(s, 0.75);
  }
  return s;
}

/* ---------------- Wikipedia tables ---------------- */

function wikiClean(s) {
  return s
    .replace(/<ref[^>]*\/>|<ref[^>]*>[\s\S]*?<\/ref>/g, "")
    .replace(/\{\{(?:small|nowrap)\|([^{}]*)\}\}/gi, "$1")
    .replace(/\{\{Full party name with color\|([^}|]*)[^}]*\}\}/gi, "$1")
    .replace(/\{\{[^{}]*\}\}/g, "")
    .replace(/\[\[(?:[^|\]]*\|)?([^\]]*)\]\]/g, "$1")
    .replace(/'''?|<[^>]+>/g, "")
    .trim();
}

/** Which pre-1956 legislature a table or heading refers to. */
function stateOf(context, yearCellRaw) {
  const s = `${context} ${yearCellRaw}`;
  if (/Madhya Bharat/i.test(s)) return "Madhya Bharat";
  if (/Vindhya/i.test(s)) return "Vindhya Pradesh";
  if (/Bhopal (State|Legislative)|Bhopal Legislative Assembly election/i.test(s)) return "Bhopal State";
  return null;
}

function parseTable(tbl, context) {
  const rows = tbl.split(/\n\|-/).slice(1);
  const carry = new Map();
  const out = [];
  for (const row of rows) {
    const cells = [];
    for (const line of row.split("\n")) {
      const l = line.trim();
      if (!l || (l[0] !== "|" && l[0] !== "!") || l.startsWith("|}") || l.startsWith("|+")) continue;
      for (let c of l.slice(1).split(/\|\||!!/)) {
        let rs = 1;
        const m = c.match(/^\s*((?:[a-z-]+\s*=\s*("[^"]*"|[^|\s]+)\s*)+)\|(.*)$/is);
        if (m && !m[1].includes("[[")) {
          const mm = m[1].match(/rowspan\s*=\s*"?\s*(\d+)/i);
          rs = mm ? Number(mm[1]) : 1;
          c = m[3];
        }
        cells.push([wikiClean(c), rs, c]);
      }
    }
    const full = [];
    const raw = [];
    let ci = 0;
    for (let col = 0; col < 10; col++) {
      const cv = carry.get(col);
      if (cv && cv[1] > 0) {
        full.push(cv[0]);
        raw.push(cv[2]);
        carry.set(col, [cv[0], cv[1] - 1, cv[2]]);
        continue;
      }
      if (ci >= cells.length) break;
      const [val, rs, rawVal] = cells[ci++];
      full.push(val);
      raw.push(rawVal);
      if (rs > 1) carry.set(col, [val, rs - 1, rawVal]);
    }
    const m = (full[0] ?? "").match(/^\s*((?:19|20)\d\d)\b(.*)$/);
    if (!m) continue;
    const vals = full.slice(1).filter(Boolean);
    out.push({
      year: Number(m[1]),
      member: vals[0] ?? "",
      party: vals.length > 1 ? vals[vals.length - 1] : "",
      by: /by/i.test(m[2]),
      state: stateOf(context, raw[0] ?? ""),
    });
  }
  return out;
}

/** Parses every member table (and bullet list) in the members section of a seat article. */
function parseSeatMembers(text) {
  const i = text.search(/\n==\s*(Members?|MLAs?)\b[^=\n]*==/i);
  if (i < 0) return [];
  const rest = text.slice(i + 1);
  const next = rest.slice(2).search(/\n==[^=]/);
  const sec = next < 0 ? rest : rest.slice(0, next + 2);
  const out = [];
  let heading = "";
  let pos = 0;
  while (pos < sec.length) {
    const t = sec.indexOf("{|", pos);
    const chunk = sec.slice(pos, t < 0 ? sec.length : t);
    for (const line of chunk.split("\n")) {
      const h = line.match(/^=+\s*(.*?)\s*=+\s*$/);
      if (h) heading = h[1];
      const b = line.match(/^\*\s*((?:19|20)\d\d)\s*:\s*(.+)$/);
      if (b) {
        const [member, party = ""] = wikiClean(b[2]).split(/\s*,\s*/);
        out.push({ year: Number(b[1]), member, party, by: false, state: stateOf(heading, "") });
      }
    }
    if (t < 0) break;
    const end = sec.indexOf("\n|}", t);
    const tbl = sec.slice(t, end < 0 ? sec.length : end);
    const cap = tbl.match(/\n\|\+\s*(.*)/);
    out.push(...parseTable(tbl, `${heading} ${cap ? cap[1] : ""}`));
    pos = end < 0 ? sec.length : end + 3;
  }
  return out;
}

function parse1957(text) {
  const i = text.indexOf("==Elected members==");
  const tbl = text.slice(i, text.indexOf("\n|}", i));
  const out = [];
  let cur = null;
  for (const r of tbl.split("\n|-").slice(1)) {
    const cells = r
      .trim()
      .replace(/^\|/, "")
      .split("||")
      .map((c) => wikiClean(c.replace(/rowspan=\d+\|/g, "")));
    if (cells.length >= 4) {
      cur = { seat: cells[0], res: cells[1] };
      out.push({ ...cur, member: cells[2], party: cells[3] });
    } else if (cells.length === 2 && cur) out.push({ ...cur, member: cells[0], party: cells[1] });
  }
  return out;
}

/* ---------------- parties ---------------- */

const PARTY = {
  INC: "Indian National Congress",
  "INC(I)": "Indian National Congress (I)",
  BJP: "Bharatiya Janata Party",
  BJS: "Bharatiya Jana Sangh",
  JS: "Bharatiya Jana Sangh",
  JNP: "Janata Party",
  "JNP(JP)": "Janata Party (JP)",
  "JNP(SC)": "Janata Party (Secular)",
  JP: "Janata Party",
  JD: "Janata Dal",
  "JD(U)": "Janata Dal (United)",
  IND: "Independent",
  PSP: "Praja Socialist Party",
  SOC: "Socialist Party",
  SOP: "Socialist Party",
  SSP: "Samyukta Socialist Party",
  SWA: "Swatantra Party",
  HMS: "Akhil Bharatiya Hindu Mahasabha",
  RRP: "Akhil Bharatiya Ram Rajya Parishad",
  CPI: "Communist Party of India",
  CPM: "Communist Party of India (Marxist)",
  BSP: "Bahujan Samaj Party",
  SP: "Samajwadi Party",
  NCP: "Nationalist Congress Party",
  GGP: "Gondwana Gantantra Party",
  BJSH: "Bharatiya Janshakti Party",
  ICS: "Indian Congress (Socialist)",
  NCJ: "Indian National Congress (Jagjivan Ram)",
  RSMD: "Rashtriya Samanta Dal",
  RPI: "Republican Party of India",
  "RPI(K)": "Republican Party of India (Khobragade)",
  RPK: "Republican Party of India (Khobragade)",
  CMM: "Chhattisgarh Mukti Morcha",
  BHRTADVSIP: "Bharat Adivasi Party",
  BAP: "Bharat Adivasi Party",
};
const PARTY_FROM_NAME = {
  "Indian National Congress": "INC",
  "Independent (politician)": "IND",
  "Independent politician": "IND",
  Independent: "IND",
  "Praja Socialist Party": "PSP",
  "Bharatiya Jana Sangh": "BJS",
  "Akhil Bharatiya Jana Sangh": "BJS",
  "Hindu Mahasabha": "HMS",
  "Akhil Bharatiya Hindu Mahasabha": "HMS",
  "Akhil Bharatiya Ram Rajya Parishad": "RRP",
  "Ram Rajya Parishad": "RRP",
  "Communist Party of India": "CPI",
  "Socialist Party (India)": "SOC",
  "Socialist Party (India, 1948)": "SOC",
  "Socialist Party": "SOC",
  "Jana Congress": "JAC",
  "Kisan Mazdoor Praja Party": "KMPP",
};
PARTY.KMPP = "Kisan Mazdoor Praja Party";
PARTY.JAC = "Jana Congress";
const wpParty = (p) => {
  const s = (p ?? "").split(" / ")[0].trim();
  return PARTY_FROM_NAME[s] ?? s;
};

/** Display form of a candidate name: drops "Smt" and turns quoted nicknames into brackets. */
function displayName(raw) {
  const s = raw
    .replace(/^\s*(smt|shrimati|shri|sh)\.?\s+/i, "")
    .replace(/\s*"([^"]+)"\s*/g, " ($1) ")
    .replace(/\s+/g, " ")
    .trim();
  const t = titleCase(s);
  return t.replace(/(^|[\s(.-])([a-z])/g, (_m, p, c) => p + c.toUpperCase());
}
const partyCode = (p) => (p === "BHRTADVSIP" ? "BAP" : p === "JS" ? "BJS" : p);

/* ---------------- main ---------------- */

async function main() {
  await mkdir(CACHE, { recursive: true });
  const links = JSON.parse(await readFile(path.join(ROOT, "scripts/history/seat-links.json"), "utf8"));
  const cons = JSON.parse(await readFile(path.join(ROOT, "src/data/constituencies.json"), "utf8"));

  const csv = async (key) => parseCsv(gunzipSync(await cached(`${key}.csv.gz`, () => fetchBuf(SRC[key]))).toString("utf8"));
  const tcpd = (await csv("tcpd")).filter((r) => r.Position === "1");
  const isMP = (r) => /madhya/i.test(r.State_Name.replace(/_/g, " "));
  const ae23 = (await csv("ae2023")).filter((r) => r.Position === "1" && isMP(r));
  const bye = (await csv("bye2022")).filter((r) => r.Position === "1" && isMP(r));

  // Wikipedia: 1957 table + seat articles
  const titlesFile = path.join(CACHE, "wiki-titles.json");
  let wikiTitles;
  if (!REFRESH && (await exists(titlesFile))) wikiTitles = JSON.parse(await readFile(titlesFile, "utf8"));
  else {
    wikiTitles = {};
    const SPECIAL = {
      84: ["Jaisinghnagar Assembly constituency"],
      97: ["Jabalpur East Assembly constituency"],
      99: ["Jabalpur Cantonment Assembly constituency"],
      100: ["Jabalpur West Assembly constituency"],
      124: ["Chaurai Assembly constituency"],
      174: ["Bagli Assembly constituency"],
      182: ["Badwaha Assembly constituency", "Barwaha Assembly constituency"],
      190: ["Barwani Assembly constituency"],
      212: ["Nagda-Khachrod Assembly constituency"],
      216: ["Ujjain North Assembly constituency"],
      217: ["Ujjain South Assembly constituency"],
      224: ["Mandsaur Assembly constituency"],
    };
    const wanted = cons.flatMap((c) => SPECIAL[c.no] ?? [`${c.name} Assembly constituency`]);
    const got = await wikiPages(wanted);
    for (const c of cons) {
      const t = (SPECIAL[c.no] ?? [`${c.name} Assembly constituency`]).find((x) => got[x]);
      wikiTitles[c.no] = t ? got[t].title : null;
    }
    await writeFile(titlesFile, JSON.stringify(wikiTitles, null, 1));
  }
  const pagesFile = path.join(CACHE, "wiki-pages.json");
  let wiki;
  if (!REFRESH && (await exists(pagesFile))) wiki = JSON.parse(await readFile(pagesFile, "utf8"));
  else {
    const all = [...new Set(Object.values(wikiTitles).filter(Boolean)), WP_1957];
    const got = await wikiPages(all);
    wiki = Object.fromEntries(Object.values(got).map((p) => [p.title, p]));
    await writeFile(pagesFile, JSON.stringify(wiki));
  }

  /* ---- eras and seat numbers ---- */
  const eraOf = (r) => {
    const y = Number(r.Year);
    if (r.DelimID === "1") return "E62";
    if (r.DelimID === "2") return "E67";
    if (r.DelimID === "3") return y <= 2002 ? "E77" : "E03";
    return "E08";
  };
  const numNames = {}; // era -> no -> Map(name -> count)
  for (const r of tcpd) {
    const e = eraOf(r);
    numNames[e] ??= {};
    const m = (numNames[e][r.Constituency_No] ??= new Map());
    const nm = r.Constituency_Name.trim();
    m.set(nm, (m.get(nm) ?? 0) + 1);
  }
  const canonical = (e, no) => [...numNames[e][no].entries()].sort((a, b) => b[1] - a[1])[0][0];

  const keysFor = (c) => {
    const b = base(c.name);
    return new Set([b, ...(links.aliases[b] ?? [])]);
  };

  // current seat -> era -> [historical numbers]
  const eraLinks = {};
  for (const c of cons) {
    const keys = keysFor(c);
    eraLinks[c.no] = {};
    for (const e of ["E62", "E67", "E77", "E03"]) {
      const over = links.eraOverrides[c.no]?.[e];
      eraLinks[c.no][e] = over ?? Object.keys(numNames[e]).filter((n) => [...numNames[e][n].keys()].some((x) => keys.has(base(x))));
    }
    // E08 numbering equals today's numbering
    eraLinks[c.no].E08 = [String(c.no)];
  }

  // Assign each TCPD row to (era, number). If a row's name clearly belongs to another
  // seat of the same era that has no winner for that poll, trust the name (TCPD has a
  // few by-election rows filed under the wrong number).
  const pollKey = (r) => `${r.Year}-${r.month}-${r.Poll_No}`;
  const byEraNo = {};
  for (const r of tcpd) {
    const e = eraOf(r);
    (byEraNo[`${e}|${r.Constituency_No}`] ??= []).push(r);
  }
  const fixes = [];
  for (const r of tcpd) {
    const e = eraOf(r);
    const nameBase = base(r.Constituency_Name);
    if (base(canonical(e, r.Constituency_No)) === nameBase) continue;
    const other = Object.keys(numNames[e]).find((n) => n !== r.Constituency_No && base(canonical(e, n)) === nameBase);
    if (!other) continue;
    const otherRows = byEraNo[`${e}|${other}`] ?? [];
    if (otherRows.some((x) => pollKey(x) === pollKey(r))) continue;
    byEraNo[`${e}|${r.Constituency_No}`] = byEraNo[`${e}|${r.Constituency_No}`].filter((x) => x !== r);
    otherRows.push(r);
    byEraNo[`${e}|${other}`] = otherRows;
    fixes.push(`${r.Year} ${r.Candidate} (${r.Party}): filed under ${e} #${r.Constituency_No} ${canonical(e, r.Constituency_No)}, moved to #${other} ${canonical(e, other)} by name`);
  }

  /* ---- 1957 ---- */
  const e57 = parse1957(wiki[WP_1957].text);
  const e57BySeatBase = {};
  for (const x of e57) (e57BySeatBase[base(x.seat)] ??= []).push(x);

  /* ---- cross-check data ---- */
  const wpMembers = {};
  for (const c of cons) {
    const t = wikiTitles[c.no];
    wpMembers[c.no] = t && wiki[t] ? parseSeatMembers(wiki[t].text) : [];
  }

  const report = [];
  const seats = {};
  const stats = { terms: 0, ok: 0, diff: 0, na: 0, resolved: 0, single: 0 };

  for (const c of cons) {
    const terms = [];
    const curBase = base(c.name);
    const keys = keysFor(c);

    // 1951-52: legislatures of Madhya Bharat, Vindhya Pradesh and Bhopal State, from the
    // seat article only (no machine-readable ECI data for these).
    let prevPre = null;
    for (const w of wpMembers[c.no].filter((x) => x.year < 1957 && x.member)) {
      // second member of a two-member seat: the party cell is spanned from the first row
      let p = wpParty(w.party);
      if ((!p || p === w.member) && prevPre?.y === w.year) p = prevPre.p;
      const t = { y: w.year, n: w.member, p: p || "—", st: w.state ?? "Madhya Pradesh (pre-1956)", src: "wpseat", chk: "single" };
      if (prevPre?.y === w.year) prevPre.two = t.two = true;
      terms.push(t);
      prevPre = t;
    }

    // 1957
    let rows57;
    const over57 = links.e57Overrides[c.no];
    if (over57) rows57 = over57.flatMap((n) => e57.filter((x) => x.seat === n));
    else rows57 = [...keys].flatMap((k) => e57BySeatBase[k] ?? []);
    // fall back to the seat article's 1957 member, matched in the 1957 table
    if (!rows57.length && !over57) {
      const wp57 = wpMembers[c.no].filter((w) => w.year === 1957 && w.member);
      for (const w of wp57) {
        const best = e57
          .map((x) => [x, personSim(w.member, x.member)])
          .sort((a, b) => b[1] - a[1])[0];
        if (best && best[1] >= 0.85) {
          rows57 = e57.filter((x) => x.seat === best[0].seat);
          report.push(`- #${c.no} ${c.name}: 1957 linked to "${best[0].seat}" by the seat article's member ${w.member}`);
          break;
        }
      }
    }
    for (const x of rows57) {
      const seat57 = links.e57Display[x.seat] ?? x.seat;
      terms.push({
        y: 1957,
        n: x.member,
        p: PARTY_FROM_NAME[x.party] ?? x.party,
        as: base(seat57) !== curBase ? seat57 : undefined,
        two: rows57.length > 1 || undefined,
        src: "wp1957",
      });
    }

    // 1962-2021 from TCPD
    for (const e of ["E62", "E67", "E77", "E03", "E08"]) {
      for (const no of eraLinks[c.no][e]) {
        for (const r of byEraNo[`${e}|${no}`] ?? []) {
          const histName = canonical(e, no);
          terms.push({
            y: Number(r.Year),
            m: Number(r.month) || undefined,
            by: r.Poll_No !== "0" || undefined,
            n: displayName(r.Candidate),
            p: partyCode(r.Party),
            vs: num(r.Vote_Share_Percentage, (x) => Number(x.toFixed(2))),
            mg: num(r.Margin, Math.round),
            as: base(histName) !== curBase && e !== "E08" ? titleCase(histName.replace(/\(.*?\)/g, "").trim()) : undefined,
            src: "tcpd",
          });
        }
      }
    }

    // 2023 general + later by-elections (today's numbering)
    for (const r of [...ae23, ...bye].filter((x) => Number(x.Constituency_No) === c.no)) {
      const general = r.Poll_No === "0" && r.Year === "2023";
      terms.push({
        y: Number(r.Year),
        m: Number(r.month) || undefined,
        by: r.Poll_No !== "0" || undefined,
        // 2023: use the spelling the rest of the app uses for the same winner
        n: general && personSim(r.Candidate, c.winner_2023) >= 0.72 ? c.winner_2023 : displayName(r.Candidate),
        p: partyCode(r.Party),
        vs: num(r.Vote_Share_Percentage, (x) => Number(x.toFixed(2))),
        mg: num(r.Margin, Math.round),
        src: "eci",
      });
    }

    terms.sort((a, b) => a.y - b.y || (a.m ?? 0) - (b.m ?? 0) || (a.by ? 1 : 0) - (b.by ? 1 : 0));

    // cross-check each term against the seat article
    const wp = wpMembers[c.no];
    const resolutions = links.resolutions[c.no] ?? {};
    for (const t of terms) {
      if (t.src === "wpseat") {
        stats.terms++;
        stats.single++;
        continue;
      }
      const same = wp.filter((w) => w.year === t.y && w.member);
      if (!same.length) {
        t.chk = "na";
      } else {
        const best = Math.max(...same.map((w) => personSim(t.n, w.member)));
        if (best >= 0.72) t.chk = "ok";
        else if (t.by) t.chk = "na";
        else if (t.two && terms.some((o) => o !== t && o.y === t.y && same.some((w) => personSim(o.n, w.member) >= 0.72))) {
          // two-member seat: the article lists only the other member
          t.chk = "na";
        } else if (links.samePerson[c.no]?.[t.y]) {
          t.chk = "ok";
          t.aka = links.samePerson[c.no][t.y];
        } else if (resolutions[t.y]) {
          t.chk = "resolved";
          t.note = resolutions[t.y];
        } else {
          t.chk = "diff";
          t.wp = same.map((w) => w.member).join(" / ");
          report.push(`- #${c.no} ${c.name} ${t.y}: data says **${t.n}** (${t.p}${t.as ? `, as ${t.as}` : ""}); Wikipedia lists **${t.wp}**`);
        }
      }
      stats.terms++;
      stats[t.chk]++;
    }

    // person ids within the seat, so repeat winners can be counted despite spelling drift
    const people = [];
    for (const t of terms) {
      const ja = tokens(t.n).map(phon).join("");
      const hit = people.find((p) =>
        p.keys.some((k) => {
          if (!k || !ja) return false;
          if (ratio(k, ja) >= 0.9) return true;
          const [s, l] = k.length <= ja.length ? [k, ja] : [ja, k];
          return s.length >= 8 && l.startsWith(s);
        })
      );
      if (hit) {
        hit.keys.push(ja);
        t.pid = hit.id;
      } else {
        const id = people.length + 1;
        people.push({ id, keys: [ja] });
        t.pid = id;
      }
    }

    // 2023 sanity check against our own seat data
    const g23 = terms.find((t) => t.y === 2023 && !t.by);
    if (!g23 || personSim(g23.n, c.winner_2023) < 0.72) {
      report.push(`- #${c.no} ${c.name}: 2023 winner mismatch: history ${g23?.n} vs constituencies.json ${c.winner_2023}`);
    }

    const eras = [];
    const pre = terms.filter((t) => t.y < 1957);
    if (pre.length) eras.push({ era: "1951–52", names: [...new Set(pre.map((t) => t.st ?? "Predecessor state"))] });
    if (rows57.length) eras.push({ era: "1957", names: [...new Set(rows57.map((x) => links.e57Display[x.seat] ?? x.seat))] });
    for (const [e, label] of [
      ["E62", "1962"],
      ["E67", "1967–1972"],
      ["E77", "1977–2003"],
    ]) {
      const nums = eraLinks[c.no][e];
      if (nums.length) eras.push({ era: label, names: [...new Set(nums.map((n) => titleCase(canonical(e, n))))] });
    }
    eras.push({ era: "2008–", names: [c.name] });

    seats[c.no] = {
      name: c.name,
      wiki: wikiTitles[c.no] ?? undefined,
      note: links.predecessorNotes[c.no] ?? undefined,
      eras,
      terms,
    };
  }

  /* ---- statewide composition, general elections only ---- */
  const comp = {};
  const add = (y, p) => {
    comp[y] ??= {};
    comp[y][p] = (comp[y][p] ?? 0) + 1;
  };
  // 1957: the member table has a few duplicated rows, so use the article's results
  // summary (which cites the ECI statistical report): 288 seats.
  for (const [p, n] of Object.entries({ INC: 232, PSP: 12, BJS: 10, HMS: 7, RRP: 5, CPI: 2, IND: 20 })) for (let k = 0; k < n; k++) add(1957, p);
  for (const r of tcpd) if (r.Poll_No === "0") add(Number(r.Year), partyCode(r.Party));
  for (const r of ae23) if (r.Poll_No === "0") add(Number(r.Year), partyCode(r.Party));
  const statewide = Object.entries(comp)
    .map(([y, parties]) => ({ y: Number(y), total: Object.values(parties).reduce((a, b) => a + b, 0), parties }))
    .sort((a, b) => a.y - b.y);

  const usedParties = new Set([...Object.values(seats).flatMap((s) => s.terms.map((t) => t.p)), ...statewide.flatMap((s) => Object.keys(s.parties))]);
  const parties = Object.fromEntries([...usedParties].sort().map((p) => [p, PARTY[p] ?? p]));

  const out = {
    builtAt: new Date().toISOString().slice(0, 10),
    sources: [
      { id: "tcpd", label: "TCPD Lok Dhaba (Ashoka University), from ECI results", url: "https://github.com/tcpd/tcpd-ld-data-archive", covers: "1962–2021, incl. by-elections" },
      { id: "eci", label: "ECI results compiled by in-rolls/eci_results", url: "https://github.com/in-rolls/eci_results", covers: "2023 general; 2024–2026 by-elections" },
      { id: "wp1957", label: "Wikipedia: 1957 Madhya Pradesh Legislative Assembly election", url: "https://en.wikipedia.org/wiki/1957_Madhya_Pradesh_Legislative_Assembly_election", covers: "1957" },
    ],
    parties,
    statewide,
    seats,
  };
  await writeFile(path.join(ROOT, "src/data/mla-history.json"), JSON.stringify(out));

  const md = [
    "# MLA history cross-check report",
    "",
    `Built ${out.builtAt} by \`scripts/build-mla-history.mjs\`. Every winner was compared with the member table of the seat's Wikipedia article.`,
    "",
    `- Terms: ${stats.terms}`,
    `- Agree with Wikipedia: ${stats.ok}`,
    `- Wikipedia lists someone else, unresolved: ${stats.diff}`,
    `- Wikipedia lists someone else, reviewed and resolved (see seat-links.json): ${stats.resolved}`,
    `- Not listed on Wikipedia (no article, no row, by-election or second member): ${stats.na}`,
    `- 1951–52 rows taken from Wikipedia seat articles only: ${stats.single}`,
    "",
    "## TCPD rows re-filed by name",
    "",
    ...(fixes.length ? fixes.map((f) => `- ${f}`) : ["None."]),
    "",
    "## Differences and linking notes",
    "",
    ...report,
    "",
  ].join("\n");
  await writeFile(path.join(ROOT, "scripts/history/crosscheck-report.md"), md);
  console.log(`seats ${Object.keys(seats).length}, terms ${stats.terms}, ok ${stats.ok}, diff ${stats.diff}, na ${stats.na}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
