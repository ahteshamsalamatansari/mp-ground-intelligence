import { connection } from "next/server";
import constituenciesJson from "@/data/constituencies.json";
import districtsJson from "@/data/districts.json";
import lokSabhaJson from "@/data/lok-sabha.json";
import {
  STARTER_EPISODES,
  STARTER_EVIDENCE,
  STARTER_ISSUES,
  STARTER_STORIES,
  STARTER_VISITS,
} from "@/data/starter-ops";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import type {
  Constituency,
  ConstituencyProfileData,
  DashboardSnapshot,
  District,
  Episode,
  EvidenceItem,
  GroundIssue,
  GroundVisit,
  LokSabhaSeat,
  StoryLead,
} from "@/types/mp-intel";

const localConstituencies = constituenciesJson as Constituency[];
const localDistricts = districtsJson as District[];
const localLokSabha = lokSabhaJson as LokSabhaSeat[];

function enrichWithConstituencyMeta<T extends { constituency_no: number }>(
  items: T[],
  byNo: Map<number, Constituency>
) {
  return items.map((item) => ({
    ...item,
    constituency_name:
      byNo.get(item.constituency_no)?.name ?? `#${item.constituency_no}`,
    district: byNo.get(item.constituency_no)?.primary_district ?? "",
  }));
}

export async function getDashboardSnapshot(): Promise<DashboardSnapshot> {
  await connection();
  const supabase = getSupabaseServerClient();

  if (supabase) {
    try {
      const [cRes, dRes, lsRes, iRes, sRes, vRes, evRes, epRes] =
        await Promise.all([
          supabase.from("constituencies").select("*").order("no"),
          supabase.from("districts").select("*").order("name"),
          supabase.from("lok_sabha_seats").select("*").order("no"),
          supabase
            .from("issues")
            .select("*")
            .order("created_at", { ascending: false })
            .limit(100),
          supabase
            .from("stories")
            .select("*")
            .order("created_at", { ascending: false })
            .limit(100),
          supabase
            .from("ground_visits")
            .select("*")
            .order("visit_date", { ascending: true })
            .limit(100),
          supabase
            .from("evidence_items")
            .select("*")
            .order("captured_at", { ascending: false })
            .limit(100),
          supabase
            .from("episodes")
            .select("*")
            .order("updated_at", { ascending: false })
            .limit(100),
        ]);

      if (!cRes.error && cRes.data && cRes.data.length > 0) {
        const constituencies = cRes.data as Constituency[];
        const byNo = new Map(constituencies.map((c) => [c.no, c]));

        return {
          sourceMode: "supabase",
          constituencies,
          districts: (dRes.data as District[]) ?? localDistricts,
          lokSabhaSeats: (lsRes.data as LokSabhaSeat[]) ?? localLokSabha,
          issues: enrichWithConstituencyMeta(
            (iRes.data ?? []) as GroundIssue[],
            byNo
          ),
          stories: enrichWithConstituencyMeta(
            (sRes.data ?? []) as StoryLead[],
            byNo
          ),
          visits: enrichWithConstituencyMeta(
            (vRes.data ?? []) as GroundVisit[],
            byNo
          ),
          evidence: enrichWithConstituencyMeta(
            (evRes.data ?? []) as EvidenceItem[],
            byNo
          ),
          episodes: enrichWithConstituencyMeta(
            (epRes.data ?? []) as Episode[],
            byNo
          ),
        };
      }
    } catch {
      // Fall back to local verified seed dataset if Supabase tables are not yet migrated/seeded
    }
  }

  return {
    sourceMode: "local-seed",
    constituencies: localConstituencies,
    districts: localDistricts,
    lokSabhaSeats: localLokSabha,
    issues: STARTER_ISSUES,
    stories: STARTER_STORIES,
    visits: STARTER_VISITS,
    evidence: STARTER_EVIDENCE,
    episodes: STARTER_EPISODES,
  };
}

export async function getConstituencyProfile(
  no: number
): Promise<ConstituencyProfileData | null> {
  if (!Number.isInteger(no) || no < 1 || no > 230) return null;

  const snapshot = await getDashboardSnapshot();
  const constituency = snapshot.constituencies.find((c) => c.no === no);
  if (!constituency) return null;

  const primaryDistrict =
    snapshot.districts.find((d) => d.name === constituency.primary_district) ??
    null;
  const lokSabhaSeat =
    snapshot.lokSabhaSeats.find((ls) => ls.no === constituency.lok_sabha_no) ??
    null;

  const sameDistrictSeats = snapshot.constituencies.filter(
    (c) =>
      c.no !== constituency.no &&
      c.primary_district === constituency.primary_district
  );
  const sameLokSabhaSeats = snapshot.constituencies.filter(
    (c) =>
      c.no !== constituency.no && c.lok_sabha_no === constituency.lok_sabha_no
  );

  return {
    sourceMode: snapshot.sourceMode,
    constituency,
    primaryDistrict,
    lokSabhaSeat,
    sameDistrictSeats,
    sameLokSabhaSeats,
    allConstituencies: snapshot.constituencies,
    issues: snapshot.issues.filter((i) => i.constituency_no === no),
    stories: snapshot.stories.filter((s) => s.constituency_no === no),
    visits: snapshot.visits.filter((v) => v.constituency_no === no),
    evidence: snapshot.evidence.filter((e) => e.constituency_no === no),
    episodes: snapshot.episodes.filter((ep) => ep.constituency_no === no),
    counts: {
      constituencies: snapshot.constituencies.length,
      issues: snapshot.issues.length,
      stories: snapshot.stories.length,
      visits: snapshot.visits.length,
      evidence: snapshot.evidence.length,
      episodes: snapshot.episodes.length,
    },
  };
}
