export const PARTY_META: Record<
  string,
  { color: string; bg: string; label: string }
> = {
  BJP: {
    color: "#ff8800",
    bg: "rgba(255, 136, 0, 0.14)",
    label: "Bharatiya Janata Party",
  },
  INC: {
    color: "#38bdf8",
    bg: "rgba(56, 189, 248, 0.14)",
    label: "Indian National Congress",
  },
  BAP: {
    color: "#22c55e",
    bg: "rgba(34, 197, 94, 0.14)",
    label: "Bharat Adivasi Party",
  },
};

export function getPartyColor(party: string | null | undefined): string {
  if (!party) return "#9ca3af";
  return PARTY_META[party]?.color ?? "#a3a3a3";
}

export function getPartyBg(party: string | null | undefined): string {
  if (!party) return "rgba(255,255,255,0.06)";
  return PARTY_META[party]?.bg ?? "rgba(255,255,255,0.06)";
}

export interface ParsedSubUnit {
  name: string;
  detail: string;
  flagged: boolean;
}

/** Parses semicolon-delimited LGD strings like "Sheopur (198 villages); Badoda (91 villages)" */
export function parseSemicolonList(raw: string | null): ParsedSubUnit[] {
  if (!raw) return [];
  return raw
    .split(";")
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const m = part.match(/^([^(]+)\((.+)\)$/);
      if (!m) {
        return { name: part, detail: "", flagged: false };
      }
      const detail = m[2].trim();
      return {
        name: m[1].trim(),
        detail,
        flagged: detail.toLowerCase().includes("check"),
      };
    });
}
