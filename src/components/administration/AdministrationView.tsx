"use client";

import Link from "next/link";
import { useCallback, useMemo, useState, useSyncExternalStore } from "react";
import { BadgeCheck, Building2, ExternalLink, Landmark, Mail, Pencil, Phone, ShieldCheck, Undo2, Users } from "lucide-react";
import { Badge, EmptyState, Field, Modal, PageHeader, SearchInput, Segmented, SectionCard, StatCard, type Tone } from "@/components/ui/primitives";
import {
  ADMIN_AS_OF,
  COMMISSIONERATE_DISTRICTS,
  COUNCIL_OF_MINISTERS,
  DISTRICT_ADMIN,
  MINISTRY_SOURCES,
  STATE_BUREAUCRACY,
  STATE_LEADERSHIP,
  hostOf,
  type DistrictOfficer,
  type Officeholder,
  type VerifyStatus,
} from "@/lib/administration";
import { BELTS, beltOfSeat, BELT_BY_ID } from "@/lib/belt-plan";
import { getPartyColor } from "@/lib/constituency-utils";
import type { DashboardSnapshot } from "@/types/mp-intel";

const OVERRIDE_KEY = "mpgi-admin-overrides";
const OVERRIDE_EVENT = "mpgi-admin-overrides-change";
type RoleKey = "collector" | "sp" | "zpCeo";
type Overrides = Record<string, Partial<Record<RoleKey, string>>>;

const STATUS_META: Record<VerifyStatus, { tone: Tone; label: string; title: string }> = {
  verified: { tone: "success", label: "Verified", title: "Confirmed by a primary or encyclopaedic source" },
  reported: { tone: "info", label: "Reported", title: "Reported in news coverage of the government order" },
  unconfirmed: { tone: "warning", label: "Unconfirmed", title: "No source reviewed confirms the current holder" },
};

function useOverrides() {
  const raw = useSyncExternalStore(
    (cb) => {
      const on = () => cb();
      window.addEventListener("storage", on);
      window.addEventListener(OVERRIDE_EVENT, on);
      return () => {
        window.removeEventListener("storage", on);
        window.removeEventListener(OVERRIDE_EVENT, on);
      };
    },
    () => window.localStorage.getItem(OVERRIDE_KEY),
    () => null
  );
  const overrides = useMemo<Overrides>(() => {
    try {
      return raw ? (JSON.parse(raw) as Overrides) : {};
    } catch {
      return {};
    }
  }, [raw]);
  const save = useCallback((next: Overrides) => {
    window.localStorage.setItem(OVERRIDE_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(OVERRIDE_EVENT));
  }, []);
  return { overrides, save };
}

const fmtSince = (s?: string) => {
  if (!s) return null;
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1).toLocaleDateString("en-IN", d ? { day: "numeric", month: "short", year: "numeric" } : { month: "short", year: "numeric" });
};

export function AdministrationView({
  snapshot,
  initialTab,
  initialDistrict,
}: {
  snapshot: DashboardSnapshot;
  initialTab: "state" | "districts";
  initialDistrict?: string;
}) {
  const [tab, setTab] = useState<"state" | "districts">(initialTab);
  const seatByNo = useMemo(() => new Map(snapshot.constituencies.map((c) => [c.no, c])), [snapshot.constituencies]);

  const districtCounts = useMemo(() => {
    let collector = 0, sp = 0, zp = 0, corrections = 0;
    for (const a of Object.values(DISTRICT_ADMIN)) {
      collector += a.collector ? 1 : 0;
      sp += a.sp ? 1 : 0;
      zp += a.zpCeo ? 1 : 0;
      for (const r of [a.collector, a.sp, a.zpCeo]) if (r?.note) corrections++;
    }
    return { collector, sp, zp, corrections };
  }, []);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Workspace"
        title="Who's Who"
        description="The Madhya Pradesh government and the officers who run all 55 districts. Every name links to its source. Postings change often, so check before you call or write."
        meta={
          <>
            <Badge tone="neutral">Compiled {fmtSince(ADMIN_AS_OF)}</Badge>
            <Badge tone="info">{COUNCIL_OF_MINISTERS.length} ministers</Badge>
            <Badge tone="info">{Object.keys(DISTRICT_ADMIN).length} districts</Badge>
          </>
        }
        actions={
          <Segmented
            label="Who's who section"
            value={tab}
            onChange={setTab}
            options={[
              { value: "state", label: "State government", icon: Landmark },
              { value: "districts", label: "District administration", icon: Building2 },
            ]}
          />
        }
      />

      {tab === "state" ? (
        <StateSection seatByNo={seatByNo} />
      ) : (
        <DistrictSection snapshot={snapshot} initialDistrict={initialDistrict} counts={districtCounts} />
      )}
    </div>
  );
}

function SeatLink({ no, seatByNo }: { no?: number; seatByNo: Map<number, DashboardSnapshot["constituencies"][number]> }) {
  if (!no) return null;
  const s = seatByNo.get(no);
  if (!s) return <span className="tabular">#{no}</span>;
  return (
    <Link href={`/constituencies/${no}`} className="inline-flex items-center gap-1 hover:text-accent-ink">
      <span className="h-2 w-2 rounded-full" style={{ background: getPartyColor(s.current_party) }} />
      <span className="tabular">{no}</span> {s.name}
    </Link>
  );
}

function SourceLink({ url }: { url: string }) {
  return (
    <a href={url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[11.5px] text-fg-subtle hover:text-accent-ink">
      {hostOf(url)} <ExternalLink className="h-3 w-3" />
    </a>
  );
}

function OfficeCard({ o, seatByNo }: { o: Officeholder; seatByNo: Map<number, DashboardSnapshot["constituencies"][number]> }) {
  const st = STATUS_META[o.status];
  return (
    <div className="card flex h-full flex-col p-4">
      <div className="flex items-start justify-between gap-2">
        <span className="eyebrow">{o.office}</span>
        <Badge tone={st.tone} title={st.title}>{st.label}</Badge>
      </div>
      <div className="mt-1.5 text-[17px] font-semibold leading-snug text-fg">{o.name ?? "Not confirmed"}</div>
      <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[12px] text-fg-muted">
        {o.since && <span>Since {fmtSince(o.since)}</span>}
        {o.seatNo && <SeatLink no={o.seatNo} seatByNo={seatByNo} />}
      </div>
      {o.note && <p className="mt-2 text-[12px] leading-relaxed text-fg-muted">{o.note}</p>}
      <div className="mt-auto pt-2.5">
        <SourceLink url={o.source} />
      </div>
    </div>
  );
}

function StateSection({ seatByNo }: { seatByNo: Map<number, DashboardSnapshot["constituencies"][number]> }) {
  const [query, setQuery] = useState("");
  const [rank, setRank] = useState("ALL");
  const ranks = ["ALL", "Cabinet Minister", "Minister of State (Independent Charge)", "Minister of State"];
  const rankLabel: Record<string, string> = { ALL: "All", "Cabinet Minister": "Cabinet", "Minister of State (Independent Charge)": "MoS (IC)", "Minister of State": "MoS" };

  const q = query.trim().toLowerCase();
  const ministers = COUNCIL_OF_MINISTERS.filter((m) => {
      if (rank !== "ALL" && m.rank !== rank && !(rank === "Cabinet Minister" && (m.rank === "Chief Minister" || m.rank === "Deputy Chief Minister"))) return false;
      if (!q) return true;
      const seat = seatByNo.get(m.seatNo);
      return [m.name, m.rank, ...m.portfolios, seat?.name, seat?.primary_district].some((x) => x?.toLowerCase().includes(q));
  });

  const byBelt = useMemo(() => {
    const m = new Map<string, number>();
    for (const x of COUNCIL_OF_MINISTERS) {
      const s = seatByNo.get(x.seatNo);
      const b = s ? beltOfSeat(s) : null;
      if (b) m.set(b, (m.get(b) ?? 0) + 1);
    }
    return m;
  }, [seatByNo]);

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
        {STATE_LEADERSHIP.map((o) => (
          <OfficeCard key={`${o.office}-${o.name}`} o={o} seatByNo={seatByNo} />
        ))}
      </div>

      <SectionCard title="Senior administration" icon={ShieldCheck} description="State-level officers. The DGP post is marked as unconfirmed.">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {STATE_BUREAUCRACY.map((o) => (
            <OfficeCard key={o.office} o={o} seatByNo={seatByNo} />
          ))}
        </div>
      </SectionCard>

      <SectionCard
        title="Council of Ministers"
        icon={Users}
        description="Mohan Yadav ministry, sworn in 25 Dec 2023, with the reported changes since. No cabinet expansion was confirmed as of compilation."
        bodyClassName="p-0"
      >
        <div className="flex flex-col gap-3 border-b border-line p-3 sm:flex-row sm:items-center sm:justify-between">
          <SearchInput value={query} onChange={setQuery} placeholder="Search minister, department or seat" className="sm:w-80" />
          <Segmented label="Rank" size="sm" value={rank} onChange={setRank} options={ranks.map((r) => ({ value: r, label: rankLabel[r] }))} />
        </div>
        <div className="overflow-x-auto">
          <table className="data-table min-w-[760px]">
            <thead>
              <tr>
                <th>Minister</th>
                <th>Rank</th>
                <th>Portfolios</th>
                <th>Constituency</th>
                <th>Belt</th>
              </tr>
            </thead>
            <tbody>
              {ministers.map((m) => {
                const seat = seatByNo.get(m.seatNo);
                const belt = seat ? BELT_BY_ID.get(beltOfSeat(seat) ?? "") : undefined;
                return (
                  <tr key={m.name}>
                    <td className="font-semibold text-fg">{m.name}</td>
                    <td className="whitespace-nowrap text-fg-muted">{m.rank}</td>
                    <td>
                      <div className="flex max-w-[420px] flex-wrap gap-1">
                        {m.portfolios.length ? (
                          m.portfolios.map((p) => (
                            <span key={p} className="rounded-md bg-surface-2 px-1.5 py-0.5 text-[11.5px] text-fg-muted">
                              {p}
                            </span>
                          ))
                        ) : (
                          <span className="text-[12px] text-fg-subtle">No portfolio listed</span>
                        )}
                      </div>
                      {m.note && <div className="mt-1 text-[11.5px] text-fg-subtle">{m.note}</div>}
                    </td>
                    <td className="whitespace-nowrap text-[12.5px] text-fg-muted">
                      <SeatLink no={m.seatNo} seatByNo={seatByNo} />
                      {seat && <div className="text-[11.5px] text-fg-subtle">{seat.primary_district}</div>}
                    </td>
                    <td className="whitespace-nowrap text-[12.5px]">
                      {belt && (
                        <span className="inline-flex items-center gap-1.5 text-fg-muted">
                          <span className="h-2 w-2 rounded-full" style={{ background: belt.color }} />
                          {belt.name}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {ministers.length === 0 && <EmptyState title="No ministers match" description="Try a different name or department." />}
        </div>
        <div className="flex flex-col gap-2 border-t border-line p-3 text-[12px] text-fg-muted sm:flex-row sm:items-start sm:justify-between">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-medium text-fg">Ministers by belt:</span>
            {BELTS.map((b) => (
              <span key={b.id} className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full" style={{ background: b.color }} />
                {b.name} <span className="tabular text-fg">{byBelt.get(b.id) ?? 0}</span>
              </span>
            ))}
          </div>
          <div className="flex flex-col gap-0.5 sm:items-end">
            {MINISTRY_SOURCES.map((s) => (
              <a key={s.url} href={s.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-fg-subtle hover:text-accent-ink">
                {s.label} <ExternalLink className="h-3 w-3" />
              </a>
            ))}
          </div>
        </div>
      </SectionCard>
    </div>
  );
}

function OfficerCell({
  officer,
  override,
}: {
  officer: DistrictOfficer | null;
  override?: string;
}) {
  if (override) {
    return (
      <div>
        <div className="font-medium text-fg">{override}</div>
        <Badge tone="accent" className="mt-0.5">Edited in this browser</Badge>
        {officer && <div className="mt-0.5 text-[11px] text-fg-subtle line-through">{officer.name}</div>}
      </div>
    );
  }
  if (!officer) return <span className="text-[12px] text-fg-subtle">Not listed on district portal</span>;
  return (
    <div className="space-y-0.5">
      <div className="font-medium text-fg">{officer.name}</div>
      <div className="flex flex-wrap gap-x-2.5 gap-y-0.5 text-[11.5px] text-fg-muted">
        {officer.phone && (
          <a href={`tel:${officer.phone.replace(/[^\d+]/g, "")}`} className="inline-flex items-center gap-1 tabular hover:text-accent-ink">
            <Phone className="h-3 w-3" /> {officer.phone}
          </a>
        )}
        {officer.email && (
          <a href={`mailto:${officer.email}`} className="inline-flex items-center gap-1 hover:text-accent-ink">
            <Mail className="h-3 w-3" /> {officer.email}
          </a>
        )}
      </div>
      {officer.note && (
        <div className="text-[11px] leading-snug text-fg-subtle">
          <BadgeCheck className="mr-0.5 inline h-3 w-3 text-info" />
          {officer.note}{" "}
          <a href={officer.source} target="_blank" rel="noreferrer" className="underline hover:text-accent-ink">
            source
          </a>
        </div>
      )}
    </div>
  );
}

function DistrictSection({
  snapshot,
  initialDistrict,
  counts,
}: {
  snapshot: DashboardSnapshot;
  initialDistrict?: string;
  counts: { collector: number; sp: number; zp: number; corrections: number };
}) {
  const { overrides, save } = useOverrides();
  const [query, setQuery] = useState(initialDistrict ?? "");
  const [belt, setBelt] = useState("ALL");
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState<Partial<Record<RoleKey, string>>>({});

  const beltOfDistrict = useMemo(() => new Map(BELTS.flatMap((b) => b.districts.map((d) => [d, b] as const))), []);
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return snapshot.districts
      .filter((d) => belt === "ALL" || beltOfDistrict.get(d.name)?.id === belt)
      .filter((d) => {
        if (!q) return true;
        const a = DISTRICT_ADMIN[d.name];
        const o = overrides[d.name] ?? {};
        return [d.name, d.division, d.headquarters, a?.collector?.name, a?.sp?.name, a?.zpCeo?.name, o.collector, o.sp, o.zpCeo].some((x) => x?.toLowerCase().includes(q));
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [snapshot.districts, query, belt, beltOfDistrict, overrides]);

  const editedCount = Object.values(overrides).filter((o) => Object.values(o).some(Boolean)).length;

  const openEdit = (name: string) => {
    setDraft(overrides[name] ?? {});
    setEditing(name);
  };
  const submitEdit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editing) return;
    const clean: Partial<Record<RoleKey, string>> = {};
    for (const k of ["collector", "sp", "zpCeo"] as RoleKey[]) if (draft[k]?.trim()) clean[k] = draft[k]!.trim();
    const next = { ...overrides };
    if (Object.keys(clean).length) next[editing] = clean;
    else delete next[editing];
    save(next);
    setEditing(null);
  };

  const editingAdmin = editing ? DISTRICT_ADMIN[editing] : null;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Collectors" value={`${counts.collector}/55`} context="District Magistrates" icon={Building2} accent />
        <StatCard label="Police chiefs" value={`${counts.sp}/55`} context="SPs, plus Police Commissioners in Bhopal and Indore" icon={ShieldCheck} />
        <StatCard label="Zila Panchayat CEOs" value={`${counts.zp}/55`} context="As listed on district portals" icon={Users} />
        <StatCard label="Corrected from orders" value={counts.corrections} context={editedCount ? `${editedCount} districts also edited in this browser` : "Postings newer than the portals"} icon={BadgeCheck} />
      </div>

      <SectionCard
        title="District administration"
        icon={Building2}
        description="Taken from each district's official NIC who's who page. Where a later transfer order supersedes the portal, the newer name is shown with its source."
        bodyClassName="p-0"
      >
        <div className="flex flex-col gap-3 border-b border-line p-3 lg:flex-row lg:items-center lg:justify-between">
          <SearchInput value={query} onChange={setQuery} placeholder="Search district or officer" className="lg:w-80" />
          <div className="overflow-x-auto">
            <Segmented label="Belt" size="sm" value={belt} onChange={setBelt} options={[{ value: "ALL", label: "All" }, ...BELTS.map((b) => ({ value: b.id, label: b.name }))]} />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="data-table min-w-[980px]">
            <thead>
              <tr>
                <th>District</th>
                <th>Collector &amp; DM</th>
                <th>SP / Police Commissioner</th>
                <th>CEO, Zila Panchayat</th>
                <th className="w-px" />
              </tr>
            </thead>
            <tbody>
              {rows.map((d) => {
                const a = DISTRICT_ADMIN[d.name];
                const o = overrides[d.name] ?? {};
                const b = beltOfDistrict.get(d.name);
                return (
                  <tr key={d.name} id={`d-${d.name}`}>
                    <td className="align-top">
                      <Link href={`/districts?d=${encodeURIComponent(d.name)}`} className="font-semibold text-fg hover:text-accent-ink">
                        {d.name}
                      </Link>
                      <div className="mt-0.5 flex items-center gap-1.5 text-[11.5px] text-fg-muted">
                        {b && <span className="h-2 w-2 rounded-full" style={{ background: b.color }} />}
                        {d.division} division
                      </div>
                      {a && (
                        <a href={a.portal} target="_blank" rel="noreferrer" className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-fg-subtle hover:text-accent-ink">
                          {hostOf(a.portal)} <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </td>
                    <td className="align-top">
                      <OfficerCell officer={a?.collector ?? null} override={o.collector} />
                    </td>
                    <td className="align-top">
                      {COMMISSIONERATE_DISTRICTS.has(d.name) && <div className="eyebrow mb-0.5">Commissioner of Police</div>}
                      <OfficerCell officer={a?.sp ?? null} override={o.sp} />
                    </td>
                    <td className="align-top">
                      <OfficerCell officer={a?.zpCeo ?? null} override={o.zpCeo} />
                    </td>
                    <td className="align-top">
                      <button type="button" className="btn-icon" aria-label={`Correct officers for ${d.name}`} title="Correct a posting" onClick={() => openEdit(d.name)}>
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {rows.length === 0 && <EmptyState title="No districts match" description="Clear the search or pick another belt." />}
        </div>
      </SectionCard>

      <Modal
        open={editing !== null}
        onClose={() => setEditing(null)}
        eyebrow="Correct a posting"
        title={editing ?? ""}
        description="Saved only in this browser, on top of the published roster. Leave a field blank to keep the published name."
        onSubmit={submitEdit}
        footer={
          <>
            {editing && overrides[editing] && (
              <button
                type="button"
                className="btn btn-ghost mr-auto"
                onClick={() => {
                  const next = { ...overrides };
                  delete next[editing];
                  save(next);
                  setEditing(null);
                }}
              >
                <Undo2 className="h-4 w-4" /> Restore published
              </button>
            )}
            <button type="button" className="btn btn-secondary" onClick={() => setEditing(null)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Save
            </button>
          </>
        }
      >
        <div className="space-y-3">
          {(
            [
              ["collector", "Collector & DM"],
              ["sp", editing && COMMISSIONERATE_DISTRICTS.has(editing) ? "Commissioner of Police" : "Superintendent of Police"],
              ["zpCeo", "CEO, Zila Panchayat"],
            ] as Array<[RoleKey, string]>
          ).map(([k, label]) => (
            <Field key={k} label={label} hint={editingAdmin?.[k]?.name ? `Published: ${editingAdmin[k]!.name}` : "Not listed on the district portal"}>
              <input className="field" value={draft[k] ?? ""} onChange={(e) => setDraft((p) => ({ ...p, [k]: e.target.value }))} placeholder={editingAdmin?.[k]?.name ?? "Officer name"} />
            </Field>
          ))}
        </div>
      </Modal>
    </div>
  );
}
