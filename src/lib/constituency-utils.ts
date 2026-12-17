export const PARTY_META: Record<string, { color: string; bg: string; label: string }> = {
  BJP: {
    color: "var(--party-bjp)",
    bg: "color-mix(in srgb, var(--party-bjp) 14%, transparent)",
    label: "Bharatiya Janata Party",
  },
  INC: {
    color: "var(--party-inc)",
    bg: "color-mix(in srgb, var(--party-inc) 14%, transparent)",
    label: "Indian National Congress",
  },
  BAP: {
    color: "var(--party-bap)",
    bg: "color-mix(in srgb, var(--party-bap) 14%, transparent)",
    label: "Bharat Adivasi Party",
  },
};

/** Theme-aware party colour (a CSS variable usable in style props and SVG style.fill). */
export function getPartyColor(party: string | null | undefined): string {
  if (!party) return "var(--party-other)";
  return PARTY_META[party]?.color ?? "var(--party-other)";
}

export function getPartyBg(party: string | null | undefined): string {
  if (!party) return "var(--surface-2)";
  return PARTY_META[party]?.bg ?? "var(--surface-2)";
}

export const RESERVATION_COLOR: Record<string, string> = {
  General: "var(--res-gen)",
  SC: "var(--res-sc)",
  ST: "var(--res-st)",
};

/**
 * The district boundary GeoJSON (52 polygons) predates the 2023 districts and
 * uses some older names. This maps boundary names to the LGD district names
 * used in districts.json. Maihar, Mauganj and Pandhurna have no polygon yet:
 * they sit inside the Satna, Rewa and Chhindwara outlines respectively.
 */
export const GEO_DISTRICT_ALIAS: Record<string, string> = {
  Khargone: "Khargone (West Nimar)",
  Khandwa: "Khandwa (East Nimar)",
  Narsinghpur: "Narsimhapur",
  Hoshangabad: "Narmadapuram",
  "Agar Malwa": "Agar-Malwa",
};

export const DISTRICTS_WITHOUT_BOUNDARY: Record<string, string> = {
  Maihar: "Satna",
  Mauganj: "Rewa",
  Pandhurna: "Chhindwara",
};

export function geoToLgdDistrict(geoName: string) {
  return GEO_DISTRICT_ALIAS[geoName] ?? geoName;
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
