"use client";

import { useOpsCollection } from "@/lib/hooks/useOpsCollection";
import type {
  DashboardSnapshot,
  Episode,
  EvidenceItem,
  GroundIssue,
  GroundVisit,
  StoryLead,
} from "@/types/mp-intel";

/**
 * Read-only view of every operational collection, resolved the same way the
 * module pages resolve them (Supabase rows, or browser storage in local mode).
 * Using this keeps dashboard/report figures identical to the module pages.
 */
export function useOpsData(snapshot: DashboardSnapshot) {
  const { sourceMode, constituencies } = snapshot;
  const issues = useOpsCollection<GroundIssue>("issues", snapshot.issues, sourceMode, constituencies).items;
  const stories = useOpsCollection<StoryLead>("stories", snapshot.stories, sourceMode, constituencies).items;
  const visits = useOpsCollection<GroundVisit>("visits", snapshot.visits, sourceMode, constituencies).items;
  const evidence = useOpsCollection<EvidenceItem>("evidence", snapshot.evidence, sourceMode, constituencies).items;
  const episodes = useOpsCollection<Episode>("episodes", snapshot.episodes, sourceMode, constituencies).items;
  return { issues, stories, visits, evidence, episodes };
}
