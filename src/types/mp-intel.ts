export type ReservationCategory = "General" | "SC" | "ST";

export type PartyCode =
  | "BJP"
  | "INC"
  | "BAP"
  | "BSP"
  | "SP"
  | "GGP"
  | "AAP"
  | "IND"
  | string;

export interface Constituency {
  no: number;
  name: string;
  reserved_for: ReservationCategory;
  primary_district: string;
  districts: string[];
  division: string | null;
  lok_sabha_no: number;
  lok_sabha_name: string;
  villages_count: number;
  urban_wards_count: number;
  tehsils_covered: string | null;
  towns_covered: string | null;
  data_check: string | null;
  lat: number;
  lng: number;
  electorate_2023: number | null;
  est_turnout_pct_2023: number | null;
  current_mla: string;
  current_party: PartyCode;
  winner_2023: string;
  winner_party_2023: PartyCode;
  winner_votes_2023: number | null;
  winner_pct_2023: number | null;
  runner_up_2023: string | null;
  runner_up_party_2023: PartyCode | null;
  runner_up_votes_2023: number | null;
  runner_up_pct_2023: number | null;
  margin_2023: number | null;
  by_election_note: string | null;
  district_population_2011: number | null;
  district_area_sq_km: number | null;
  district_density_per_sq_km: number | null;
  research_notes?: string;
}

export interface District {
  name: string;
  lgd_code: number;
  census_2011_code: string;
  tehsils_count: number;
  villages_count: number;
  inhabited_villages_count: number;
  vidhan_sabha_seats_text: string;
  lok_sabha_seats_text: string;
  code: string;
  headquarters: string;
  division: string;
  area_sq_km: number;
  population_2011: number;
  density_per_sq_km: number;
  lat: number;
  lng: number;
}

export interface LokSabhaSeat {
  no: number;
  name: string;
  reserved_for: ReservationCategory;
  vidhan_sabha_seats_text: string;
  vidhan_sabha_count: number;
  villages_count: number;
  districts_text: string;
}

export type IssueCategory =
  | "Roads"
  | "Water"
  | "Education"
  | "Healthcare"
  | "Employment"
  | "Agriculture"
  | "Electricity"
  | "Governance";

export type IssueSeverity = "Low" | "Medium" | "High" | "Critical";
export type IssueStatus = "Open" | "Investigating" | "Verified" | "Resolved";

export interface GroundIssue {
  id: string;
  constituency_no: number;
  constituency_name: string;
  district: string;
  title: string;
  category: IssueCategory;
  severity: IssueSeverity;
  status: IssueStatus;
  location_label: string;
  summary: string;
  created_at: string;
}

export type StoryStatus = "Lead" | "Field Check" | "Confirmed" | "Greenlit";

export interface StoryLead {
  id: string;
  constituency_no: number;
  constituency_name: string;
  title: string;
  angle: string;
  source_contact: string;
  priority: "Normal" | "High" | "Urgent";
  status: StoryStatus;
  created_at: string;
}

export type VisitStatus = "Planned" | "In Field" | "Completed" | "Cancelled";

export interface GroundVisit {
  id: string;
  constituency_no: number;
  constituency_name: string;
  district: string;
  visit_date: string;
  location_name: string;
  lat: number;
  lng: number;
  contact_name: string;
  contact_role: string;
  contact_phone: string;
  objective: string;
  notes?: string;
  status: VisitStatus;
}

export type EvidenceType = "News" | "Document" | "Photo" | "Source";

export interface EvidenceItem {
  id: string;
  constituency_no: number;
  constituency_name: string;
  issue_id?: string | null;
  story_id?: string | null;
  title: string;
  evidence_type: EvidenceType;
  source_url: string;
  notes: string;
  captured_at: string;
}

export type EpisodeStage =
  | "Research"
  | "Script"
  | "Shoot"
  | "Edit"
  | "Published";

export interface Episode {
  id: string;
  constituency_no: number;
  constituency_name: string;
  story_id?: string | null;
  title: string;
  stage: EpisodeStage;
  assignee: string;
  script_notes?: string;
  target_publish_date: string;
  updated_at: string;
}

export interface DashboardSnapshot {
  sourceMode: "supabase" | "local-seed";
  constituencies: Constituency[];
  districts: District[];
  lokSabhaSeats: LokSabhaSeat[];
  issues: GroundIssue[];
  stories: StoryLead[];
  visits: GroundVisit[];
  evidence: EvidenceItem[];
  episodes: Episode[];
}

export interface ConstituencyProfileData {
  sourceMode: "supabase" | "local-seed";
  constituency: Constituency;
  primaryDistrict: District | null;
  lokSabhaSeat: LokSabhaSeat | null;
  sameDistrictSeats: Constituency[];
  sameLokSabhaSeats: Constituency[];
  allConstituencies: Constituency[];
  issues: GroundIssue[];
  stories: StoryLead[];
  visits: GroundVisit[];
  evidence: EvidenceItem[];
  episodes: Episode[];
  counts: {
    constituencies: number;
    issues: number;
    stories: number;
    visits: number;
    evidence: number;
    episodes: number;
  };
}
