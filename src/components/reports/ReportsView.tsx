"use client";

import { motion } from "motion/react";
import { useMemo } from "react";
import { AlertTriangle, Archive, Clapperboard, Compass, MapPin, Sparkles } from "lucide-react";
import { staggerContainer, staggerItem } from "@/components/ui/MotionPrimitives";
import { PageHeader, SectionCard, SourceModeBadge, StatCard } from "@/components/ui/primitives";
import { useOpsData } from "@/lib/hooks/useOpsData";
import type { DashboardSnapshot } from "@/types/mp-intel";

type Row = { label: string; value: number; hint?: string };

const TONE_BG: Record<string, string> = {
  accent: "bg-accent",
  info: "bg-info",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
  neutral: "bg-fg-subtle",
};

/** Accessible horizontal bar list: values are always printed as text too. */
function BarList({ rows, tone = "accent", max, suffix = "", empty = "No data yet." }: { rows: Row[]; tone?: string; max?: number; suffix?: string; empty?: string }) {
  const top = max ?? Math.max(1, ...rows.map((r) => r.value));
  if (rows.length === 0 || rows.every((r) => r.value === 0)) return <p className="text-[13px] text-fg-muted">{empty}</p>;
  return (
    <ul className="space-y-2.5">
      {rows.map((r, i) => (
        <li key={r.label}>
          <div className="flex items-baseline justify-between gap-2 text-[12.5px]">
            <span className="truncate text-fg">{r.label}</span>
            <span className="shrink-0 font-semibold text-fg tabular">
              {r.value}
              {suffix}
              {r.hint && <span className="ml-1 font-normal text-fg-muted">{r.hint}</span>}
            </span>
          </div>
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-surface-2">
            <motion.div
              initial={{ scaleX: 0 }}
              whileInView={{ scaleX: Math.min(1, r.value / top) }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.03, ease: [0.22, 1, 0.36, 1] }}
              style={{ transformOrigin: "left" }}
              className={`h-full rounded-full ${TONE_BG[tone]}`}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

function countBy<T>(items: T[], key: (t: T) => string, order?: string[]): Row[] {
  const m = new Map<string, number>();
  for (const it of items) m.set(key(it), (m.get(key(it)) ?? 0) + 1);
  const labels = order ?? Array.from(m.keys()).sort((a, b) => (m.get(b) ?? 0) - (m.get(a) ?? 0));
  return labels.map((l) => ({ label: l, value: m.get(l) ?? 0 }));
}

export function ReportsView({ snapshot }: { snapshot: DashboardSnapshot }) {
  const { issues, stories, visits, evidence, episodes } = useOpsData(snapshot);

  const data = useMemo(() => {
    const seatDistrict = new Map(snapshot.constituencies.map((c) => [c.no, c.primary_district]));
    const seatDivision = new Map(snapshot.constituencies.map((c) => [c.no, c.division ?? "Unassigned"]));

    const covered = new Set<number>();
    for (const list of [issues, stories, visits, evidence, episodes]) list.forEach((x) => covered.add(x.constituency_no));

    const divisions = Array.from(new Set(snapshot.constituencies.map((c) => c.division ?? "Unassigned"))).sort();
    const coverageByDivision: Row[] = divisions.map((d) => {
      const total = snapshot.constituencies.filter((c) => (c.division ?? "Unassigned") === d).length;
      const hit = Array.from(covered).filter((no) => seatDivision.get(no) === d).length;
      return { label: d, value: total ? Math.round((hit / total) * 100) : 0, hint: `(${hit}/${total})` };
    });

    const issuesByDistrict = countBy(issues, (i) => seatDistrict.get(i.constituency_no) ?? "Unknown").slice(0, 10);

    const visitMonths = countBy(visits, (v) => v.visit_date.slice(0, 7)).sort((a, b) => a.label.localeCompare(b.label));
    const visitMonthRows = visitMonths.map((r) => {
      const [y, m] = r.label.split("-").map(Number);
      return { ...r, label: y && m ? new Date(y, m - 1, 1).toLocaleDateString("en-IN", { month: "short", year: "numeric" }) : r.label };
    });

    const linkedEvidence = evidence.filter((e) => e.issue_id || e.story_id).length;
    const issuesWithEvidence = new Set(evidence.map((e) => e.issue_id).filter(Boolean)).size;
    const storiesWithEvidence = new Set(evidence.map((e) => e.story_id).filter(Boolean)).size;

    return {
      covered: covered.size,
      coverageByDivision,
      issuesByCategory: countBy(issues, (i) => i.category),
      issuesBySeverity: countBy(issues, (i) => i.severity, ["Critical", "High", "Medium", "Low"]),
      issuesByStatus: countBy(issues, (i) => i.status, ["Open", "Investigating", "Verified", "Resolved"]),
      issuesByDistrict,
      storiesByStatus: countBy(stories, (s) => s.status, ["Lead", "Field Check", "Confirmed", "Greenlit"]),
      episodesByStage: countBy(episodes, (e) => e.stage, ["Research", "Script", "Shoot", "Edit", "Published"]),
      visitsByStatus: countBy(visits, (v) => v.status, ["Planned", "In Field", "Completed", "Cancelled"]),
      visitMonthRows,
      evidenceByType: countBy(evidence, (e) => e.evidence_type, ["Document", "News", "Photo", "Source"]),
      linkedEvidence,
      issuesWithEvidence,
      storiesWithEvidence,
      withUrl: evidence.filter((e) => e.source_url).length,
    };
  }, [snapshot.constituencies, issues, stories, visits, evidence, episodes]);

  const total = snapshot.constituencies.length;
  const pct = (n: number, d: number) => (d ? Math.round((n / d) * 100) : 0);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Production"
        title="Reports & Analytics"
        description="Current state of the research operation, computed from the records in this workspace. Figures are point-in-time counts; no historical trend is implied."
        meta={<SourceModeBadge mode={snapshot.sourceMode} />}
      />

      <motion.div variants={staggerContainer} initial="hidden" animate="show" className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {[
          { label: "Seat coverage", value: `${pct(data.covered, total)}%`, context: `${data.covered} of ${total} seats have any record`, icon: Compass },
          { label: "Issues", value: issues.length, context: `${pct(data.issuesWithEvidence, issues.length)}% have evidence`, icon: AlertTriangle },
          { label: "Story leads", value: stories.length, context: `${pct(data.storiesWithEvidence, stories.length)}% have evidence`, icon: Sparkles },
          { label: "Ground visits", value: visits.length, context: `${visits.filter((v) => v.status === "Completed").length} completed`, icon: MapPin },
          { label: "Evidence items", value: evidence.length, context: `${data.linkedEvidence} linked · ${data.withUrl} with URL`, icon: Archive },
          { label: "Episodes", value: episodes.length, context: `${episodes.filter((e) => e.stage === "Published").length} published`, icon: Clapperboard },
        ].map((k) => (
          <motion.div key={k.label} variants={staggerItem}>
            <StatCard label={k.label} value={k.value} context={k.context} icon={k.icon} />
          </motion.div>
        ))}
      </motion.div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
        <SectionCard title="Issues by category" icon={AlertTriangle}>
          <BarList rows={data.issuesByCategory} tone="accent" />
        </SectionCard>
        <SectionCard title="Issues by severity" icon={AlertTriangle}>
          <BarList rows={data.issuesBySeverity} tone="danger" />
          <div className="mt-5 border-t border-line pt-4">
            <h3 className="mb-3 text-[13px] font-semibold text-fg">By verification status</h3>
            <BarList rows={data.issuesByStatus} tone="info" />
          </div>
        </SectionCard>
        <SectionCard title="Issues by district" description="Top 10 districts by logged issues." icon={MapPin}>
          <BarList rows={data.issuesByDistrict} tone="warning" />
        </SectionCard>

        <SectionCard title="Research coverage by division" description="Share of seats with at least one issue, lead, visit, evidence item or episode." icon={Compass} className="lg:col-span-2 xl:col-span-1">
          <BarList rows={data.coverageByDivision} tone="success" max={100} suffix="%" />
        </SectionCard>
        <SectionCard title="Story production progress" icon={Sparkles}>
          <BarList rows={data.storiesByStatus} tone="info" empty="No story leads yet." />
          <div className="mt-5 border-t border-line pt-4">
            <h3 className="mb-3 text-[13px] font-semibold text-fg">Episodes by stage</h3>
            <BarList rows={data.episodesByStage} tone="accent" empty="No episodes yet." />
          </div>
        </SectionCard>
        <SectionCard title="Ground visit activity" icon={MapPin}>
          <BarList rows={data.visitsByStatus} tone="success" empty="No visits yet." />
          <div className="mt-5 border-t border-line pt-4">
            <h3 className="mb-3 text-[13px] font-semibold text-fg">Visits by scheduled month</h3>
            <BarList rows={data.visitMonthRows} tone="neutral" empty="No visits yet." />
          </div>
        </SectionCard>

        <SectionCard title="Evidence collection" icon={Archive} className="lg:col-span-2 xl:col-span-3">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div>
              <h3 className="mb-3 text-[13px] font-semibold text-fg">By type</h3>
              <BarList rows={data.evidenceByType} tone="accent" empty="The vault is empty." />
            </div>
            <div>
              <h3 className="mb-3 text-[13px] font-semibold text-fg">Linkage</h3>
              <BarList
                rows={[
                  { label: "Linked to an issue or story", value: data.linkedEvidence },
                  { label: "Unlinked", value: evidence.length - data.linkedEvidence },
                  { label: "Has a source URL", value: data.withUrl },
                ]}
                tone="info"
                max={Math.max(1, evidence.length)}
              />
              <p className="mt-3 text-[11.5px] text-fg-subtle">A source URL records where an item came from; it is not a verification status.</p>
            </div>
          </div>
        </SectionCard>
      </div>
    </div>
  );
}
