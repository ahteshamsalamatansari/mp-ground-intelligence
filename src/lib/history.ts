/**
 * Political history of Madhya Pradesh: Chief Ministers since the 1956
 * reorganisation, and the shapes of the per-seat MLA history built by
 * scripts/build-mla-history.mjs (data in src/data/mla-history.json, which is
 * read only on the server; see history-data.ts).
 */

export interface HistoryTerm {
  /** Election year */
  y: number;
  /** Month of the poll, when recorded */
  m?: number;
  /** By-election */
  by?: boolean;
  /** Winner */
  n: string;
  /** Party code (see HistoryData.parties) */
  p: string;
  /** Vote share %, margin in votes (TCPD/ECI rows only) */
  vs?: number;
  mg?: number;
  /** Seat name at the time, when it differs from today's name */
  as?: string;
  /** Pre-1956 legislature (Madhya Bharat, Vindhya Pradesh, Bhopal State) */
  st?: string;
  /** Member of a two-member seat (1951-57) */
  two?: boolean;
  src: "tcpd" | "eci" | "wp1957" | "wpseat";
  /** Cross-check against the seat's Wikipedia article */
  chk?: "ok" | "diff" | "na" | "resolved" | "single";
  /** What Wikipedia lists instead, when chk = diff */
  wp?: string;
  /** Another spelling of the same person */
  aka?: string;
  /** Reviewer's note, when chk = resolved */
  note?: string;
  /** Person id within the seat: same id = same person */
  pid: number;
}

export interface SeatHistory {
  name: string;
  wiki?: string;
  note?: string;
  eras: Array<{ era: string; names: string[] }>;
  terms: HistoryTerm[];
}

export interface StatewideResult {
  y: number;
  total: number;
  parties: Record<string, number>;
}

export interface HistorySource {
  id: string;
  label: string;
  url: string;
  covers: string;
}

export interface SeatIndexRow {
  no: number;
  name: string;
  district: string;
  reserved: string;
  firstYear: number | null;
  elections: number;
  byElections: number;
  people: number;
  strip: Array<{ y: number; p: string; by?: boolean }>;
  topParty: { p: string; wins: number } | null;
  topPerson: { n: string; wins: number } | null;
  flagged: number;
}

/* ---------------- Chief Ministers ---------------- */

export interface ChiefMinisterTerm {
  name: string;
  party: string;
  from: string;
  to: string | null;
  /** Constituency at the time, as named then */
  seat: string;
  /** Today's seat number, when the seat still exists under the same name */
  seatNo?: number;
  note?: string;
}

export interface PresidentsRule {
  from: string;
  to: string;
  note: string;
}

const WIKI_CM = "https://en.wikipedia.org/wiki/List_of_chief_ministers_of_Madhya_Pradesh";
export const CM_SOURCE = WIKI_CM;

/** Chief Ministers of Madhya Pradesh from the reorganisation of 1 November 1956. */
export const CHIEF_MINISTERS: ChiefMinisterTerm[] = [
  {
    name: "Ravishankar Shukla",
    party: "INC",
    from: "1956-11-01",
    to: "1956-12-31",
    seat: "Saraipali (now in Chhattisgarh)",
    note: "Chief Minister of the old Nagpur-based state from 26 Jan 1950. He continued after the 1956 reorganisation and died in office.",
  },
  { name: "Bhagwantrao Mandloi", party: "INC", from: "1957-01-09", to: "1957-01-31", seat: "Khandwa", seatNo: 177, note: "Took over after Shukla's death, until Katju was chosen." },
  { name: "Kailash Nath Katju", party: "INC", from: "1957-01-31", to: "1962-03-12", seat: "Jaora", seatNo: 222 },
  { name: "Bhagwantrao Mandloi", party: "INC", from: "1962-03-12", to: "1963-09-30", seat: "Khandwa", seatNo: 177 },
  {
    name: "Dwarka Prasad Mishra",
    party: "INC",
    from: "1963-09-30",
    to: "1967-07-30",
    seat: "Katangi (Jabalpur district)",
    note: "This Katangi was a Jabalpur-district seat abolished in 1977. It is not today's Katangi in Balaghat. His government fell when Govind Narayan Singh and other MLAs defected.",
  },
  {
    name: "Govind Narayan Singh",
    party: "SVD",
    from: "1967-07-30",
    to: "1969-03-13",
    seat: "Rampur-Baghelan",
    seatNo: 67,
    note: "First non-Congress Chief Minister, heading a Samyukta Vidhayak Dal coalition.",
  },
  { name: "Raja Nareshchandra Singh", party: "SVD", from: "1969-03-13", to: "1969-03-26", seat: "Pussore (now in Chhattisgarh)", note: "Resigned after 13 days." },
  { name: "Shyama Charan Shukla", party: "INC", from: "1969-03-26", to: "1972-01-29", seat: "Rajim (now in Chhattisgarh)" },
  { name: "Prakash Chandra Sethi", party: "INC", from: "1972-01-29", to: "1975-12-23", seat: "Ujjain North", seatNo: 216 },
  { name: "Shyama Charan Shukla", party: "INC", from: "1975-12-23", to: "1977-04-30", seat: "Rajim (now in Chhattisgarh)" },
  { name: "Kailash Chandra Joshi", party: "JNP", from: "1977-06-24", to: "1978-01-18", seat: "Bagli", seatNo: 174 },
  { name: "Virendra Kumar Sakhlecha", party: "JNP", from: "1978-01-18", to: "1980-01-20", seat: "Jawad", seatNo: 230 },
  { name: "Sunder Lal Patwa", party: "JNP", from: "1980-01-20", to: "1980-02-17", seat: "Mandsaur", seatNo: 224 },
  {
    name: "Arjun Singh",
    party: "INC(I)",
    from: "1980-06-09",
    to: "1985-03-13",
    seat: "Churhat",
    seatNo: 76,
    note: "Re-elected in March 1985 and sworn in again, but stepped down two days later to become Governor of Punjab.",
  },
  { name: "Motilal Vora", party: "INC", from: "1985-03-13", to: "1988-02-14", seat: "Durg (now in Chhattisgarh)" },
  { name: "Arjun Singh", party: "INC", from: "1988-02-14", to: "1989-01-25", seat: "Kharsia (now in Chhattisgarh)", note: "Entered the assembly through the Kharsia by-election of 1988." },
  { name: "Motilal Vora", party: "INC", from: "1989-01-25", to: "1989-12-09", seat: "Durg (now in Chhattisgarh)" },
  { name: "Shyama Charan Shukla", party: "INC", from: "1989-12-09", to: "1990-03-05", seat: "Not an MLA", note: "Held office for three months before the 1990 election without contesting an assembly seat." },
  { name: "Sunder Lal Patwa", party: "BJP", from: "1990-03-05", to: "1992-12-15", seat: "Bhojpur", seatNo: 141, note: "Dismissed with three other BJP state governments after the demolition of the Babri Masjid." },
  {
    name: "Digvijaya Singh",
    party: "INC",
    from: "1993-12-07",
    to: "2003-12-08",
    seat: "Chachoura, then Raghogarh",
    seatNo: 31,
    note: "Two full terms. He won Chachoura (seat 30) in a 1994 by-election and Raghogarh (seat 31) in 1998.",
  },
  { name: "Uma Bharti", party: "BJP", from: "2003-12-08", to: "2004-08-23", seat: "Malhara", seatNo: 53, note: "Resigned after an arrest warrant in the 1994 Hubli flag case." },
  { name: "Babulal Gaur", party: "BJP", from: "2004-08-23", to: "2005-11-29", seat: "Govindpura", seatNo: 154 },
  {
    name: "Shivraj Singh Chouhan",
    party: "BJP",
    from: "2005-11-29",
    to: "2018-12-17",
    seat: "Budhni",
    seatNo: 156,
    note: "Was the Vidisha Lok Sabha MP when sworn in. He entered the assembly from Budhni in a 2006 by-election and won the 2008 and 2013 elections.",
  },
  {
    name: "Kamal Nath",
    party: "INC",
    from: "2018-12-17",
    to: "2020-03-23",
    seat: "Chhindwara",
    seatNo: 126,
    note: "Won Chhindwara in a 2019 by-election. His government fell when 22 MLAs aligned with Jyotiraditya Scindia resigned.",
  },
  { name: "Shivraj Singh Chouhan", party: "BJP", from: "2020-03-23", to: "2023-12-13", seat: "Budhni", seatNo: 156 },
  { name: "Mohan Yadav", party: "BJP", from: "2023-12-13", to: null, seat: "Ujjain Dakshin", seatNo: 217 },
];

export const PRESIDENTS_RULE: PresidentsRule[] = [
  { from: "1977-04-30", to: "1977-06-24", note: "The assembly was dissolved after the Emergency. Elections followed in June 1977." },
  { from: "1980-02-17", to: "1980-06-09", note: "The Janata government was dismissed after the 1980 Lok Sabha election." },
  { from: "1992-12-15", to: "1993-12-07", note: "Imposed after the demolition of the Babri Masjid on 6 December 1992." },
];

/** Heads of the states merged into Madhya Pradesh on 1 November 1956. */
export const PRE_1956_HEADS: Array<{ state: string; people: Array<{ name: string; from: string; to: string; note?: string }> }> = [
  {
    state: "Madhya Pradesh (Nagpur capital, 1950–56)",
    people: [{ name: "Ravishankar Shukla", from: "1950-01-26", to: "1956-10-31" }],
  },
  {
    state: "Madhya Bharat (1948–56)",
    people: [
      { name: "Liladhar Joshi", from: "1948-05-28", to: "1949-05", note: "Prime Minister" },
      { name: "Gopikrishna Vijayavargiya", from: "1949-05", to: "1950-10-18", note: "Prime Minister, Chief Minister from 26 Jan 1950" },
      { name: "Takhatmal Jain", from: "1950-10-18", to: "1952-03-31" },
      { name: "Mishrilal Gangwal", from: "1952-03-31", to: "1955-04-16" },
      { name: "Takhatmal Jain", from: "1955-04-16", to: "1956-10-31" },
    ],
  },
  {
    state: "Vindhya Pradesh (1948–56)",
    people: [{ name: "Shambhu Nath Shukla", from: "1952-03-31", to: "1956-10-31", note: "No Chief Minister in 1950–52, while it was a Chief Commissioner's province" }],
  },
  {
    state: "Bhopal State (1949–56)",
    people: [{ name: "Shankar Dayal Sharma", from: "1952-03-31", to: "1956-10-31", note: "Later President of India" }],
  },
];

/* ---------------- parties ---------------- */

const PARTY_COLOR: Record<string, string> = {
  INC: "var(--party-inc)",
  "INC(I)": "var(--party-inc)",
  NCJ: "var(--party-inc)",
  ICS: "#0ea5e9",
  BJP: "var(--party-bjp)",
  BJS: "#d97706",
  BJSH: "#f59e0b",
  JNP: "#16a34a",
  "JNP(JP)": "#16a34a",
  "JNP(SC)": "#16a34a",
  JP: "#16a34a",
  SVD: "#16a34a",
  JD: "#059669",
  "JD(U)": "#059669",
  BSP: "#3b5bdb",
  SP: "#dc2626",
  PSP: "#e11d48",
  SOC: "#e11d48",
  SOP: "#e11d48",
  SSP: "#e11d48",
  KMPP: "#e11d48",
  CPI: "#b91c1c",
  CPM: "#b91c1c",
  HMS: "#ea580c",
  RRP: "#f97316",
  SWA: "#0891b2",
  GGP: "#65a30d",
  BAP: "var(--party-bap)",
  JAC: "#0d9488",
};

export function historyPartyColor(p: string | null | undefined) {
  if (!p) return "var(--party-other)";
  return PARTY_COLOR[p] ?? "var(--party-other)";
}

/** Short label for a party code: codes we could not expand are shown as-is. */
export const PARTY_SHORT: Record<string, string> = {
  "INC(I)": "INC(I)",
  IND: "Ind",
  SVD: "SVD",
};

export const PARTY_EXTRA: Record<string, string> = {
  SVD: "Samyukta Vidhayak Dal",
};

/* ---------------- formatting ---------------- */

export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function fmtDate(s: string | null) {
  if (!s) return "present";
  const [y, m, d] = s.split("-").map(Number);
  if (!m) return String(y);
  if (!d) return `${MONTHS[m - 1]} ${y}`;
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

/** Length of a tenure, e.g. "4 yr 2 mo", "13 days". */
export function tenure(from: string, to: string | null) {
  const a = new Date(from);
  const b = to ? new Date(to) : new Date();
  const days = Math.max(0, Math.round((b.getTime() - a.getTime()) / 86400000));
  if (days < 60) return `${days} day${days === 1 ? "" : "s"}`;
  const months = Math.round(days / 30.44);
  const y = Math.floor(months / 12);
  const mo = months % 12;
  if (!y) return `${mo} mo`;
  return mo ? `${y} yr ${mo} mo` : `${y} yr`;
}
