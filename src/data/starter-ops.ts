import starterOpsJson from "@/data/starter-ops.json";
import type {
  Episode,
  EvidenceItem,
  GroundIssue,
  GroundVisit,
  StoryLead,
} from "@/types/mp-intel";

export const STARTER_ISSUES = starterOpsJson.issues as GroundIssue[];
export const STARTER_STORIES = starterOpsJson.stories as StoryLead[];
export const STARTER_VISITS = starterOpsJson.visits as GroundVisit[];
export const STARTER_EVIDENCE = starterOpsJson.evidence as EvidenceItem[];
export const STARTER_EPISODES = starterOpsJson.episodes as Episode[];
