"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import {
  AlertTriangle,
  Archive,
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  Clapperboard,
  ExternalLink,
  History,
  MapPin,
  Save,
  Sparkles,
  Users,
} from "lucide-react";
import { MPMiniSeatMap } from "@/components/map/MPGeoMap";
import { useOpsCollection } from "@/lib/hooks/useOpsCollection";
import { SourceModeBadge } from "@/components/ui/primitives";
import {
  getPartyBg,
  getPartyColor,
  parseSemicolonList,
} from "@/lib/constituency-utils";
import type { ConstituencyProfileData } from "@/types/mp-intel";

interface ConstituencyProfileProps {
  data: ConstituencyProfileData;
}

export function ConstituencyProfile({ data }: ConstituencyProfileProps) {
  const {
    constituency: c,
    primaryDistrict,
    lokSabhaSeat,
    sameDistrictSeats,
    sameLokSabhaSeats,
    allConstituencies,
    sourceMode,
  } = data;

  // Resolve ops records the same way module pages do (Supabase or browser storage),
  // then scope them to this seat.
  const allIssues = useOpsCollection("issues", data.issues, sourceMode, allConstituencies).items;
  const allStories = useOpsCollection("stories", data.stories, sourceMode, allConstituencies).items;
  const allVisits = useOpsCollection("visits", data.visits, sourceMode, allConstituencies).items;
  const allEvidence = useOpsCollection("evidence", data.evidence, sourceMode, allConstituencies).items;
  const allEpisodes = useOpsCollection("episodes", data.episodes, sourceMode, allConstituencies).items;
  const issues = allIssues.filter((x) => x.constituency_no === c.no);
  const stories = allStories.filter((x) => x.constituency_no === c.no);
  const visits = allVisits.filter((x) => x.constituency_no === c.no);
  const evidence = allEvidence.filter((x) => x.constituency_no === c.no);
  const episodes = allEpisodes.filter((x) => x.constituency_no === c.no);

  const storageKey = `mp-intel-notes-${c.no}`;
  const storedNotes = useSyncExternalStore(
    (onStoreChange) => {
      window.addEventListener("storage", onStoreChange);
      return () => window.removeEventListener("storage", onStoreChange);
    },
    () => window.localStorage.getItem(storageKey) ?? c.research_notes ?? "",
    () => c.research_notes ?? ""
  );
  const [draftNotes, setDraftNotes] = useState<string | null>(null);
  const notes = draftNotes ?? storedNotes;
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">(
    "idle"
  );
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  const tehsils = useMemo(
    () => parseSemicolonList(c.tehsils_covered),
    [c.tehsils_covered]
  );
  const towns = useMemo(
    () => parseSemicolonList(c.towns_covered),
    [c.towns_covered]
  );

  const prevSeat =
    c.no > 1 ? allConstituencies.find((s) => s.no === c.no - 1) : null;
  const nextSeat =
    c.no < 230 ? allConstituencies.find((s) => s.no === c.no + 1) : null;

  const handleSaveNotes = async () => {
    setSaveState("saving");
    setSaveMessage(null);
    window.localStorage.setItem(storageKey, notes);
    try {
      const res = await fetch(`/api/constituencies/${c.no}/notes`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ research_notes: notes }),
      });
      const json = (await res.json()) as { savedTo?: string };
      setSaveState("saved");
      setSaveMessage(
        json.savedTo === "supabase"
          ? "Saved to Supabase"
          : "Saved locally in browser (connect Supabase to sync)"
      );
      setTimeout(() => setSaveState("idle"), 2000);
    } catch {
      setSaveState("saved");
      setSaveMessage("Saved locally in browser");
      setTimeout(() => setSaveState("idle"), 2000);
    }
  };

  const osmUrl = `https://www.openstreetmap.org/?mlat=${c.lat}&mlon=${c.lng}#map=11/${c.lat}/${c.lng}`;

  return (
      <div className="space-y-5">
        {/* Top Breadcrumb + Prev/Next Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/constituencies"
            className="inline-flex items-center gap-1.5 font-mono-tech text-xs text-fg-muted hover:text-accent-ink transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All 230 Constituencies
          </Link>

          <div className="flex items-center gap-2 font-mono-tech text-xs">
            {prevSeat && (
              <Link
                href={`/constituencies/${prevSeat.no}`}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-line bg-surface text-fg hover:border-accent hover:text-fg"
              >
                <ArrowLeft className="h-3 w-3" />#{prevSeat.no} {prevSeat.name}
              </Link>
            )}
            {nextSeat && (
              <Link
                href={`/constituencies/${nextSeat.no}`}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-line bg-surface text-fg hover:border-accent hover:text-fg"
              >
                #{nextSeat.no} {nextSeat.name}
                <ArrowRight className="h-3 w-3" />
              </Link>
            )}
          </div>
        </div>

        {/* Hero Dossier Header */}
        <section className="card p-5 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 font-mono-tech text-[11px]">
                <span className="px-2 py-0.5 rounded bg-accent/15 text-accent-ink font-semibold">
                  Assembly constituency {c.no}
                </span>
                <span className="px-2 py-0.5 rounded border border-line bg-surface-2 text-fg">
                  Reserved: {c.reserved_for}
                </span>
                <span className="px-2 py-0.5 rounded border border-line bg-surface-2 text-fg">
                  {c.division ?? "MP"} Division
                </span>
                <span
                  className="px-2 py-0.5 rounded font-semibold"
                  style={{
                    color: getPartyColor(c.current_party),
                    backgroundColor: getPartyBg(c.current_party),
                  }}
                >
                  {c.current_party} held
                </span>
                <SourceModeBadge mode={sourceMode} />
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-3">
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-fg">
                  {c.name}
                </h1>
                <Link
                  href={`/history/${c.no}`}
                  className="btn btn-secondary btn-sm"
                >
                  <History className="h-3.5 w-3.5" />
                  MLA history
                </Link>
              </div>
              <p className="text-sm text-fg-muted mt-1">
                District{c.districts.length > 1 ? "s" : ""}:{" "}
                <strong className="text-fg">
                  {c.districts.join(", ")}
                </strong>{" "}
                · Lok Sabha:{" "}
                <strong className="text-fg">
                  #{c.lok_sabha_no} {c.lok_sabha_name}
                </strong>{" "}
                {lokSabhaSeat && (
                  <span className="text-fg-muted">
                    ({lokSabhaSeat.reserved_for})
                  </span>
                )}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-3 shrink-0">
              <div className="w-56">
                <MPMiniSeatMap seat={c} />
              </div>
              <a
                href={osmUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded border border-line bg-surface-2 font-mono-tech text-xs text-fg hover:border-accent hover:text-fg transition-colors"
              >
                <MapPin className="h-3.5 w-3.5 text-accent-ink" />
                {c.lat.toFixed(4)}°N, {c.lng.toFixed(4)}°E
                <ExternalLink className="h-3 w-3 text-fg-muted" />
              </a>
            </div>
          </div>

          {/* Alerts for By-Elections or LGD Data Checks */}
          {(c.by_election_note || c.data_check) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
              {c.by_election_note && (
                <div className="rounded border border-info/40 bg-info/10 px-3.5 py-2.5 text-xs text-info-ink">
                  <div className="font-mono-tech text-[10px] uppercase tracking-wider text-info-ink font-semibold">
                    Post-2023 Mandate Update
                  </div>
                  <p className="mt-1">{c.by_election_note}</p>
                </div>
              )}
              {c.data_check && (
                <div className="rounded border border-warning/40 bg-warning/10 px-3.5 py-2.5 text-xs text-warning-ink">
                  <div className="flex items-center gap-1.5 font-mono-tech text-[10px] uppercase tracking-wider text-warning-ink font-semibold">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    LGD Boundary / Mapping Check
                  </div>
                  <p className="mt-1">{c.data_check}</p>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Election Mandate + LGD Demographics */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* 2023 Electoral Card */}
          <div className="lg:col-span-6 card p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-accent-ink" />
                <h2 className="font-display text-base font-bold text-fg">
                  Electoral Profile &amp; 2023 Mandate
                </h2>
              </div>
              <span className="font-mono-tech text-[11px] text-fg-muted">
                MARGIN:{" "}
                <strong className="text-fg">
                  {c.margin_2023?.toLocaleString("en-IN") ?? "—"}
                </strong>
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2.5 font-mono-tech">
              <div className="rounded border border-line bg-surface-2 p-3">
                <div className="text-[10px] text-fg-muted uppercase">
                  Sitting MLA
                </div>
                <div className="text-sm font-semibold text-fg mt-1">
                  {c.current_mla}
                </div>
                <div
                  className="text-[11px] mt-0.5"
                  style={{ color: getPartyColor(c.current_party) }}
                >
                  {c.current_party}
                </div>
              </div>
              <div className="rounded border border-line bg-surface-2 p-3">
                <div className="text-[10px] text-fg-muted uppercase">
                  2023 Electorate
                </div>
                <div className="text-sm font-semibold text-fg mt-1">
                  {c.electorate_2023?.toLocaleString("en-IN") ?? "—"}
                </div>
                <div className="text-[11px] text-fg-muted mt-0.5">
                  Registered Voters
                </div>
              </div>
              <div className="rounded border border-line bg-surface-2 p-3">
                <div className="text-[10px] text-fg-muted uppercase">
                  Est. Turnout
                </div>
                <div className="text-sm font-semibold text-fg mt-1">
                  {c.est_turnout_pct_2023
                    ? `${c.est_turnout_pct_2023}%`
                    : "—"}
                </div>
                <div className="text-[11px] text-fg-muted mt-0.5">
                  Assembly 2023
                </div>
              </div>
            </div>

            {/* Winner vs Runner-Up Comparison Bars */}
            <div className="space-y-3 pt-1">
              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span>
                    <strong className="text-fg">{c.winner_2023}</strong>{" "}
                    <span
                      className="font-mono-tech text-[11px]"
                      style={{ color: getPartyColor(c.winner_party_2023) }}
                    >
                      ({c.winner_party_2023} · 2023 Winner)
                    </span>
                  </span>
                  <span className="font-mono-tech text-fg">
                    {c.winner_votes_2023?.toLocaleString("en-IN") ?? "—"} (
                    {c.winner_pct_2023 ?? "—"}%)
                  </span>
                </div>
                <div className="h-2 rounded-full bg-surface-2 overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{
                      width: `${Math.min(100, c.winner_pct_2023 ?? 0)}%`,
                    }}
                    transition={{ duration: 0.7, ease: "easeOut" }}
                    className="h-full rounded-full"
                    style={{
                      backgroundColor: getPartyColor(c.winner_party_2023),
                    }}
                  />
                </div>
              </div>

              {c.runner_up_2023 && (
                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span>
                      <strong className="text-fg">
                        {c.runner_up_2023}
                      </strong>{" "}
                      <span
                        className="font-mono-tech text-[11px]"
                        style={{
                          color: getPartyColor(c.runner_up_party_2023),
                        }}
                      >
                        ({c.runner_up_party_2023} · Runner-up)
                      </span>
                    </span>
                    <span className="font-mono-tech text-fg">
                      {c.runner_up_votes_2023?.toLocaleString("en-IN") ?? "—"} (
                      {c.runner_up_pct_2023 ?? "—"}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-surface-2 overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{
                        width: `${Math.min(100, c.runner_up_pct_2023 ?? 0)}%`,
                      }}
                      transition={{ duration: 0.7, delay: 0.12, ease: "easeOut" }}
                      className="h-full rounded-full opacity-80"
                      style={{
                        backgroundColor: getPartyColor(c.runner_up_party_2023),
                      }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* District Demographics & LGD Footprint */}
          <div className="lg:col-span-6 card p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <div className="flex items-center gap-2">
                <Building2 className="h-4 w-4 text-accent-ink" />
                <h2 className="font-display text-base font-bold text-fg">
                  Administrative &amp; District Context
                </h2>
              </div>
              <span className="font-mono-tech text-[11px] text-fg-muted">
                {c.villages_count} VILLAGES · {c.urban_wards_count} WARDS
              </span>
            </div>

            {primaryDistrict && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-mono-tech">
                <div className="rounded border border-line bg-surface-2 p-2.5">
                  <div className="text-[10px] text-fg-muted uppercase">
                    District Pop (2011)
                  </div>
                  <div className="text-xs font-semibold text-fg mt-1">
                    {primaryDistrict.population_2011?.toLocaleString("en-IN") ??
                      "—"}
                  </div>
                </div>
                <div className="rounded border border-line bg-surface-2 p-2.5">
                  <div className="text-[10px] text-fg-muted uppercase">
                    Area / Density
                  </div>
                  <div className="text-xs font-semibold text-fg mt-1">
                    {primaryDistrict.area_sq_km?.toLocaleString("en-IN") ?? "—"}{" "}
                    km² · {primaryDistrict.density_per_sq_km ?? "—"}/km²
                  </div>
                </div>
                <div className="rounded border border-line bg-surface-2 p-2.5">
                  <div className="text-[10px] text-fg-muted uppercase">
                    District HQ
                  </div>
                  <div className="text-xs font-semibold text-fg mt-1">
                    {primaryDistrict.headquarters ?? primaryDistrict.name} (
                    {primaryDistrict.code})
                  </div>
                </div>
                <div className="rounded border border-line bg-surface-2 p-2.5">
                  <div className="text-[10px] text-fg-muted uppercase">
                    LGD Code
                  </div>
                  <div className="text-xs font-semibold text-fg mt-1">
                    {primaryDistrict.lgd_code} ·{" "}
                    {primaryDistrict.tehsils_count} tehsils
                  </div>
                </div>
              </div>
            )}

            {/* Tehsils Breakdown */}
            <div>
              <div className="font-mono-tech text-[10px] uppercase tracking-wider text-fg-muted mb-2">
                Tehsils Covered ({tehsils.length})
              </div>
              {tehsils.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {tehsils.map((t, i) => (
                    <span
                      key={`${t.name}-${i}`}
                      className="inline-flex items-center gap-1.5 rounded border border-line bg-surface-2 px-2.5 py-1 text-xs text-fg"
                    >
                      <span>{t.name}</span>
                      {t.detail && (
                        <span className="font-mono-tech text-[10px] text-fg-muted">
                          {t.detail}
                        </span>
                      )}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-fg-muted">
                  No rural tehsil-village mapping listed in LGD.
                </p>
              )}
            </div>

            {/* Towns / Urban Bodies Breakdown */}
            <div>
              <div className="font-mono-tech text-[10px] uppercase tracking-wider text-fg-muted mb-2">
                Towns &amp; Urban Bodies ({towns.length})
              </div>
              {towns.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {towns.map((t, i) => (
                    <span
                      key={`${t.name}-${i}`}
                      className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1 text-xs ${
                        t.flagged
                          ? "border-warning/40 bg-warning/10 text-warning-ink"
                          : "border-line bg-surface-2 text-fg"
                      }`}
                    >
                      <span>{t.name}</span>
                      {t.detail && (
                        <span className="font-mono-tech text-[10px] opacity-80">
                          {t.detail}
                        </span>
                      )}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-fg-muted">
                  No town wards listed under this seat in LGD.
                </p>
              )}
            </div>
          </div>
        </section>

        {/* Research Notes + Linked Ground Ops */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Research Scratchpad */}
          <div className="lg:col-span-5 card p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-fg">
                Constituency Research Brief
              </h2>
              <button
                type="button"
                onClick={handleSaveNotes}
                disabled={saveState === "saving"}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-accent text-accent-fg font-mono-tech text-xs font-semibold hover:bg-accent-hover disabled:opacity-60 transition-colors"
              >
                {saveState === "saved" ? (
                  <>
                    <Check className="h-3.5 w-3.5" /> Saved
                  </>
                ) : (
                  <>
                    <Save className="h-3.5 w-3.5" /> Save Brief
                  </>
                )}
              </button>
            </div>
            <textarea
              value={notes}
              onChange={(e) => setDraftNotes(e.target.value)}
              rows={7}
              placeholder={`Add local caste/community dynamics, key panchayat leaders, booth-level notes, or episode hooks for #${c.no} ${c.name}...`}
              className="w-full rounded border border-line bg-input p-3 text-xs text-fg placeholder:text-fg-subtle focus:outline-none focus:border-accent leading-relaxed"
            />
            {saveMessage && (
              <div className="font-mono-tech text-[11px] text-success-ink">
                {saveMessage}
              </div>
            )}
          </div>

          {/* Linked Ground Modules */}
          <div className="lg:col-span-7 card p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <h2 className="font-display text-base font-bold text-fg">
                Linked Ground Operations
              </h2>
              <div className="font-mono-tech text-[11px] text-fg-muted">
                {issues.length} Issues · {stories.length} Stories ·{" "}
                {visits.length} Visits · {evidence.length} Evidence ·{" "}
                {episodes.length} Episodes
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              {/* Issues */}
              <div className="rounded border border-line bg-surface-2 p-3 space-y-2">
                <div className="flex items-center justify-between font-mono-tech text-[11px] text-accent-ink">
                  <span className="flex items-center gap-1.5">
                    <AlertTriangle className="h-3.5 w-3.5" /> Issues (
                    {issues.length})
                  </span>
                  <Link href="/issues" className="hover:underline">
                    Manage →
                  </Link>
                </div>
                {issues.length > 0 ? (
                  issues.map((iss) => (
                    <div key={iss.id} className="text-xs text-fg">
                      <span className="font-mono-tech text-[10px] text-fg-muted">
                        [{iss.category}]
                      </span>{" "}
                      {iss.title}
                    </div>
                  ))
                ) : (
                  <div className="text-xs text-fg-subtle">
                    No issues logged yet for {c.name}.
                  </div>
                )}
              </div>

              {/* Stories */}
              <div className="rounded border border-line bg-surface-2 p-3 space-y-2">
                <div className="flex items-center justify-between font-mono-tech text-[11px] text-info-ink">
                  <span className="flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5" /> Story Leads (
                    {stories.length})
                  </span>
                  <Link href="/stories" className="hover:underline">
                    Manage →
                  </Link>
                </div>
                {stories.length > 0 ? (
                  stories.map((st) => (
                    <div key={st.id} className="text-xs text-fg">
                      <span className="font-mono-tech text-[10px] text-fg-muted">
                        [{st.status}]
                      </span>{" "}
                      {st.title}
                    </div>
                  ))
                ) : (
                  <div className="text-xs text-fg-subtle">
                    No story leads captured yet.
                  </div>
                )}
              </div>

              {/* Visits */}
              <div className="rounded border border-line bg-surface-2 p-3 space-y-2">
                <div className="flex items-center justify-between font-mono-tech text-[11px] text-success-ink">
                  <span className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5" /> Ground Visits (
                    {visits.length})
                  </span>
                  <Link href="/visits" className="hover:underline">
                    Planner →
                  </Link>
                </div>
                {visits.length > 0 ? (
                  visits.map((v) => (
                    <div key={v.id} className="text-xs text-fg">
                      <span className="font-mono-tech text-[10px] text-fg-muted">
                        {v.visit_date}:
                      </span>{" "}
                      {v.location_name} ({v.contact_name})
                    </div>
                  ))
                ) : (
                  <div className="text-xs text-fg-subtle">
                    No visits scheduled yet.
                  </div>
                )}
              </div>

              {/* Evidence & Episodes */}
              <div className="rounded border border-line bg-surface-2 p-3 space-y-2">
                <div className="flex items-center justify-between font-mono-tech text-[11px] text-fg">
                  <span className="flex items-center gap-1.5">
                    <Clapperboard className="h-3.5 w-3.5 text-accent-ink" />{" "}
                    Episodes ({episodes.length}) &amp; Vault ({evidence.length})
                  </span>
                  <Link
                    href="/pipeline"
                    className="text-accent-ink hover:underline"
                  >
                    Pipeline →
                  </Link>
                </div>
                {episodes.length > 0 || evidence.length > 0 ? (
                  <div className="space-y-1">
                    {episodes.map((ep) => (
                      <div key={ep.id} className="text-xs text-fg">
                        <span className="font-mono-tech text-[10px] text-accent-ink">
                          [{ep.stage}]
                        </span>{" "}
                        {ep.title}
                      </div>
                    ))}
                    {evidence.map((ev) => (
                      <div
                        key={ev.id}
                        className="text-xs text-fg-muted flex items-center gap-1"
                      >
                        <Archive className="h-3 w-3 shrink-0" />
                        <span className="truncate">{ev.title}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-xs text-fg-subtle">
                    No episodes or evidence items linked yet.
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Neighboring / Peer Seats */}
        <section className="card p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <div className="font-mono-tech text-[10px] uppercase tracking-wider text-fg-muted mb-2">
                Other Seats in {c.primary_district} District (
                {sameDistrictSeats.length})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {sameDistrictSeats.length > 0 ? (
                  sameDistrictSeats.map((s) => (
                    <Link
                      key={s.no}
                      href={`/constituencies/${s.no}`}
                      className="rounded border border-line bg-surface-2 px-2.5 py-1 text-xs text-fg hover:border-accent hover:text-fg transition-colors"
                    >
                      <span className="font-mono-tech text-accent-ink mr-1">
                        #{s.no}
                      </span>
                      {s.name}
                      <span
                        className="font-mono-tech text-[10px] ml-1.5"
                        style={{ color: getPartyColor(s.current_party) }}
                      >
                        {s.current_party}
                      </span>
                    </Link>
                  ))
                ) : (
                  <span className="text-xs text-fg-muted">
                    Only constituency in {c.primary_district}.
                  </span>
                )}
              </div>
            </div>

            <div>
              <div className="font-mono-tech text-[10px] uppercase tracking-wider text-fg-muted mb-2">
                Peer Seats in {c.lok_sabha_name} Lok Sabha (
                {sameLokSabhaSeats.length})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {sameLokSabhaSeats.map((s) => (
                  <Link
                    key={s.no}
                    href={`/constituencies/${s.no}`}
                    className="rounded border border-line bg-surface-2 px-2.5 py-1 text-xs text-fg hover:border-accent hover:text-fg transition-colors"
                  >
                    <span className="font-mono-tech text-accent-ink mr-1">
                      #{s.no}
                    </span>
                    {s.name}
                    <span
                      className="font-mono-tech text-[10px] ml-1.5"
                      style={{ color: getPartyColor(s.current_party) }}
                    >
                      {s.current_party}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>
      </div>
  );
}
