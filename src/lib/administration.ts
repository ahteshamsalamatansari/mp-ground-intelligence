import districtAdminJson from "@/data/district-admin.json";

/** Date the rosters below were compiled and cross-checked. */
export const ADMIN_AS_OF = "2026-12-17";

export type VerifyStatus = "verified" | "reported" | "unconfirmed";

export interface Officeholder {
  office: string;
  name: string | null;
  since?: string;
  seatNo?: number;
  status: VerifyStatus;
  note?: string;
  source: string;
}

export interface Minister {
  name: string;
  rank: "Chief Minister" | "Deputy Chief Minister" | "Cabinet Minister" | "Minister of State (Independent Charge)" | "Minister of State";
  portfolios: string[];
  seatNo: number;
  note?: string;
}

export interface DistrictOfficer {
  name: string;
  email?: string | null;
  phone?: string | null;
  source: string;
  note?: string;
}

export interface DistrictAdmin {
  portal: string;
  collector: DistrictOfficer | null;
  sp: DistrictOfficer | null;
  zpCeo: DistrictOfficer | null;
}

export const DISTRICT_ADMIN = districtAdminJson as Record<string, DistrictAdmin>;

/** Districts policed under the commissionerate system: the "SP" slot holds the Commissioner of Police. */
export const COMMISSIONERATE_DISTRICTS = new Set(["Bhopal", "Indore"]);

const WIKI_MINISTRY = "https://en.wikipedia.org/wiki/Mohan_Yadav_ministry";

export const STATE_LEADERSHIP: Officeholder[] = [
  {
    office: "Governor",
    name: "Mangubhai C. Patel",
    since: "2021-07-08",
    status: "verified",
    note: "His five-year term ended in July 2026. He continues in office until a successor takes charge (Art. 156(3)), as the MP High Court confirmed in September 2026.",
    source: "https://lawbeat.in/amp/news-updates/mp-high-court-governor-can-continue-beyond-five-year-term-until-successor-takes-charge-1632809",
  },
  { office: "Chief Minister", name: "Dr. Mohan Yadav", since: "2023-12-13", seatNo: 217, status: "verified", source: WIKI_MINISTRY },
  { office: "Deputy Chief Minister", name: "Jagdish Devda", since: "2023-12-13", seatNo: 225, status: "verified", source: WIKI_MINISTRY },
  { office: "Deputy Chief Minister", name: "Rajendra Shukla", since: "2023-12-13", seatNo: 74, status: "verified", source: WIKI_MINISTRY },
  { office: "Speaker, Vidhan Sabha", name: "Narendra Singh Tomar", seatNo: 7, status: "verified", source: "https://en.wikipedia.org/wiki/16th_Madhya_Pradesh_Assembly" },
  { office: "Leader of Opposition", name: "Umang Singhar", seatNo: 197, status: "verified", source: WIKI_MINISTRY },
];

export const STATE_BUREAUCRACY: Officeholder[] = [
  {
    office: "Chief Secretary",
    name: "Ashok Barnwal",
    since: "2026-07-23",
    status: "reported",
    note: "IAS 1991. Took over after Anurag Jain became NITI Aayog CEO. He is due to retire in January 2027.",
    source: "https://theprint.in/india/ashok-barnwal-new-chief-secretary-of-madhya-pradesh/2993933/",
  },
  {
    office: "Director General of Police",
    name: null,
    status: "unconfirmed",
    note: "Kailash Makwana was due to retire on 30 Nov 2026. The UPSC panel named Varun Kapoor, Upendra Jain and Pragya Richa Srivastava. No source reviewed confirms who was appointed.",
    source: "https://www.amarujala.com/madhya-pradesh/bhopal/mp-new-dgp-appointment-process-gains-pace-file-reaches-chief-secretary-three-ips-officers-in-panel-2026-11-22",
  },
  {
    office: "Principal Secretary to CM",
    name: "Sukhveer Singh",
    since: "2026-10-13",
    status: "reported",
    source: "https://english.dainikjagranmpcg.com/states/madhya-pradesh/mp-ias-transfer-11-collectors-changed-key-appointments/article-38513",
  },
  {
    office: "Advocate General",
    name: "Manoj Dwivedi",
    since: "2026-12",
    status: "reported",
    source: "https://whispersinthecorridors.com/news/manoj-dwivedi-appointed-madhya-pradesh-advocate-general",
  },
];

/**
 * Council of Ministers as constituted on 25 Dec 2023, with later changes that
 * have been reported. Portfolio lists follow the public allocation and can lag
 * reallocations.
 */
export const COUNCIL_OF_MINISTERS: Minister[] = [
  { name: "Dr. Mohan Yadav", rank: "Chief Minister", seatNo: 217, portfolios: ["General Administration", "Home", "Public Relations", "Jails", "Mining", "Aviation", "Industrial Policy & Investment Promotion", "Animal Husbandry & Dairy (from Jul 2026)", "All unallocated departments"] },
  { name: "Jagdish Devda", rank: "Deputy Chief Minister", seatNo: 225, portfolios: ["Finance", "Commercial Tax"] },
  { name: "Rajendra Shukla", rank: "Deputy Chief Minister", seatNo: 74, portfolios: ["Public Health", "Medical Education"] },
  { name: "Prahlad Singh Patel", rank: "Cabinet Minister", seatNo: 119, portfolios: ["Panchayat & Rural Development", "Labour"] },
  { name: "Rakesh Singh", rank: "Cabinet Minister", seatNo: 100, portfolios: ["Public Works"] },
  { name: "Uday Pratap Singh", rank: "Cabinet Minister", seatNo: 121, portfolios: ["Transport", "School Education"] },
  { name: "Kailash Vijayvargiya", rank: "Cabinet Minister", seatNo: 204, portfolios: ["Urban Development & Housing", "Parliamentary Affairs"] },
  { name: "Vishvas Sarang", rank: "Cabinet Minister", seatNo: 151, portfolios: ["Sports & Youth Welfare", "Co-operatives"] },
  { name: "Pradhuman Singh Tomar", rank: "Cabinet Minister", seatNo: 15, portfolios: ["Energy"] },
  { name: "Tulsi Ram Silawat", rank: "Cabinet Minister", seatNo: 211, portfolios: ["Water Resources"] },
  { name: "Adal Singh Kansana", rank: "Cabinet Minister", seatNo: 5, portfolios: ["Farmers' Welfare & Agriculture Development"] },
  { name: "Narayan Singh Kushwah", rank: "Cabinet Minister", seatNo: 17, portfolios: ["Social Justice", "Horticulture & Food Processing"] },
  { name: "Kunwar Vijay Shah", rank: "Cabinet Minister", seatNo: 176, portfolios: ["Tribal Affairs", "Public Assets Management", "Bhopal Gas Tragedy Relief & Rehabilitation"] },
  { name: "Karan Singh Verma", rank: "Cabinet Minister", seatNo: 158, portfolios: ["Revenue"] },
  { name: "Sampatiya Uikey", rank: "Cabinet Minister", seatNo: 107, portfolios: ["Public Health Engineering"] },
  { name: "Nirmala Bhuria", rank: "Cabinet Minister", seatNo: 195, portfolios: ["Women & Child Development"] },
  { name: "Govind Singh Rajput", rank: "Cabinet Minister", seatNo: 37, portfolios: ["Food, Civil Supplies & Consumer Protection"] },
  { name: "Inder Singh Parmar", rank: "Cabinet Minister", seatNo: 168, portfolios: ["Higher Education", "Technical Education"] },
  { name: "Nagar Singh Chouhan", rank: "Cabinet Minister", seatNo: 191, portfolios: ["Scheduled Castes Welfare"] },
  { name: "Chetanya Kasyap", rank: "Cabinet Minister", seatNo: 220, portfolios: ["Micro, Small & Medium Enterprises"], note: "Made in-charge minister for Indore district in Nov 2026." },
  { name: "Rakesh Shukla", rank: "Cabinet Minister", seatNo: 12, portfolios: ["New & Renewable Energy"], note: "The seat dataset lists the Mehgaon MLA as \"Rajesh Shukla\". The name is kept as published and not changed." },
  { name: "Krishna Gaur", rank: "Minister of State (Independent Charge)", seatNo: 154, portfolios: ["OBC & Minority Welfare"] },
  { name: "Dharmendra Singh Lodhi", rank: "Minister of State (Independent Charge)", seatNo: 56, portfolios: ["Culture", "Tourism", "Religious Trusts & Endowments"] },
  { name: "Dilip Jaiswal", rank: "Minister of State (Independent Charge)", seatNo: 86, portfolios: ["Cottage & Village Industries"] },
  { name: "Gautam Tetwal", rank: "Minister of State (Independent Charge)", seatNo: 164, portfolios: ["Skill Development & Employment"] },
  { name: "Lakhan Patel", rank: "Minister of State (Independent Charge)", seatNo: 54, portfolios: [], note: "Animal Husbandry & Dairy was withdrawn and placed under the CM in July 2026." },
  { name: "Narayan Singh Panwar", rank: "Minister of State (Independent Charge)", seatNo: 161, portfolios: ["Fisheries & Fishermen Welfare"] },
  { name: "Radha Singh", rank: "Minister of State", seatNo: 79, portfolios: ["Panchayat & Rural Development"] },
  { name: "Pratima Bagri", rank: "Minister of State", seatNo: 62, portfolios: ["Urban Development & Housing"] },
  { name: "Dileep Ahirwar", rank: "Minister of State", seatNo: 49, portfolios: ["Forest & Environment"] },
  { name: "Narendra Shivaji Patel", rank: "Minister of State", seatNo: 140, portfolios: ["Public Health & Family Welfare"] },
];

export const MINISTRY_SOURCES = [
  { label: "Mohan Yadav ministry (Wikipedia)", url: WIKI_MINISTRY },
  { label: "Animal Husbandry portfolio moved to CM, Jul 2026 (Herald Goa)", url: "https://www.heraldgoa.in/globe-nation/madhya-pradesh-cabinet-reshuffle-buzz-grows-after-cm-mohan-yadav-takes-back-ministers-portfolio/481967/" },
  { label: "Cabinet expansion still under discussion, Nov 2026 (Patrika)", url: "https://www.patrika.com/indore-news/indore-incharge-minister-change-cm-mohan-yadav-chaitanya-kashyap-cabinet-expansion-21088520" },
];

export function hostOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}
