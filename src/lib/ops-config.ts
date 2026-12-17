export type OpsEntityKey =
  | "issues"
  | "stories"
  | "evidence"
  | "visits"
  | "episodes";

interface EntityConfig {
  table: string;
  allowedFields: readonly string[];
  requiredOnCreate: readonly string[];
}

export const OPS_ENTITY_CONFIG: Record<OpsEntityKey, EntityConfig> = {
  issues: {
    table: "issues",
    allowedFields: [
      "constituency_no",
      "title",
      "category",
      "severity",
      "status",
      "location_label",
      "summary",
    ],
    requiredOnCreate: ["constituency_no", "title", "category"],
  },
  stories: {
    table: "stories",
    allowedFields: [
      "constituency_no",
      "title",
      "angle",
      "source_contact",
      "priority",
      "status",
    ],
    requiredOnCreate: ["constituency_no", "title"],
  },
  evidence: {
    table: "evidence_items",
    allowedFields: [
      "constituency_no",
      "issue_id",
      "story_id",
      "title",
      "evidence_type",
      "source_url",
      "notes",
    ],
    requiredOnCreate: ["constituency_no", "title", "evidence_type"],
  },
  visits: {
    table: "ground_visits",
    allowedFields: [
      "constituency_no",
      "visit_date",
      "location_name",
      "lat",
      "lng",
      "contact_name",
      "contact_role",
      "contact_phone",
      "objective",
      "notes",
      "status",
    ],
    requiredOnCreate: ["constituency_no", "visit_date", "location_name"],
  },
  episodes: {
    table: "episodes",
    allowedFields: [
      "constituency_no",
      "story_id",
      "title",
      "stage",
      "assignee",
      "script_notes",
      "target_publish_date",
    ],
    requiredOnCreate: ["constituency_no", "title"],
  },
};

export function isOpsEntity(value: string): value is OpsEntityKey {
  return value in OPS_ENTITY_CONFIG;
}

export function pickAllowedFields(
  payload: Record<string, unknown>,
  allowedFields: readonly string[]
): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const key of allowedFields) {
    if (key in payload && payload[key] !== undefined) {
      result[key] = payload[key];
    }
  }
  return result;
}
