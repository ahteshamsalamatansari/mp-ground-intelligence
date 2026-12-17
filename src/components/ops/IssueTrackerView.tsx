"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Archive,
  ExternalLink,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { ConstituencySelect } from "@/components/ops/ConstituencySelect";
import { AppShell } from "@/components/shell/AppShell";
import { useOpsCollection } from "@/lib/hooks/useOpsCollection";
import type {
  DashboardSnapshot,
  EvidenceItem,
  EvidenceType,
  GroundIssue,
  IssueCategory,
  IssueSeverity,
  IssueStatus,
} from "@/types/mp-intel";

interface IssueTrackerViewProps {
  snapshot: DashboardSnapshot;
}

const CATEGORIES: IssueCategory[] = [
  "Roads",
  "Water",
  "Education",
  "Healthcare",
  "Employment",
  "Agriculture",
  "Electricity",
  "Governance",
];

const SEVERITIES: IssueSeverity[] = ["Low", "Medium", "High", "Critical"];
const STATUSES: IssueStatus[] = [
  "Open",
  "Investigating",
  "Verified",
  "Resolved",
];

const SEVERITY_STYLE: Record<IssueSeverity, string> = {
  Low: "bg-[#262626] text-[#9ca3af]",
  Medium: "bg-[#38bdf8]/15 text-[#38bdf8]",
  High: "bg-[#eab308]/15 text-[#eab308]",
  Critical: "bg-[#ef4444]/15 text-[#ef4444]",
};

export function IssueTrackerView({ snapshot }: IssueTrackerViewProps) {
  const { items: issues, busy, error, createItem, updateItem, deleteItem } =
    useOpsCollection<GroundIssue>(
      "issues",
      snapshot.issues,
      snapshot.sourceMode,
      snapshot.constituencies
    );

  const { items: evidenceList, createItem: createEvidence } =
    useOpsCollection<EvidenceItem>(
      "evidence",
      snapshot.evidence,
      snapshot.sourceMode,
      snapshot.constituencies
    );

  const [query, setQuery] = useState("");
  const [catFilter, setCatFilter] = useState<string>("ALL");
  const [sevFilter, setSevFilter] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [constituencyNo, setConstituencyNo] = useState<number>(1);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<IssueCategory>("Roads");
  const [severity, setSeverity] = useState<IssueSeverity>("High");
  const [status, setStatus] = useState<IssueStatus>("Open");
  const [locationLabel, setLocationLabel] = useState("");
  const [summary, setSummary] = useState("");

  // Quick evidence attach drawer for an issue
  const [attachIssue, setAttachIssue] = useState<GroundIssue | null>(null);
  const [evTitle, setEvTitle] = useState("");
  const [evType, setEvType] = useState<EvidenceType>("Document");
  const [evUrl, setEvUrl] = useState("");
  const [evNotes, setEvNotes] = useState("");

  const evidenceByIssue = useMemo(() => {
    const map = new Map<string, EvidenceItem[]>();
    for (const ev of evidenceList) {
      if (!ev.issue_id) continue;
      const arr = map.get(ev.issue_id) ?? [];
      arr.push(ev);
      map.set(ev.issue_id, arr);
    }
    return map;
  }, [evidenceList]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const iss of issues) {
      counts[iss.category] = (counts[iss.category] || 0) + 1;
    }
    return counts;
  }, [issues]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return issues.filter((iss) => {
      if (catFilter !== "ALL" && iss.category !== catFilter) return false;
      if (sevFilter !== "ALL" && iss.severity !== sevFilter) return false;
      if (statusFilter !== "ALL" && iss.status !== statusFilter) return false;
      if (!q) return true;
      return (
        iss.title.toLowerCase().includes(q) ||
        iss.constituency_name.toLowerCase().includes(q) ||
        iss.district.toLowerCase().includes(q) ||
        iss.location_label.toLowerCase().includes(q) ||
        String(iss.constituency_no) === q
      );
    });
  }, [issues, query, catFilter, sevFilter, statusFilter]);

  const openCreate = () => {
    setEditingId(null);
    setConstituencyNo(1);
    setTitle("");
    setCategory("Roads");
    setSeverity("High");
    setStatus("Open");
    setLocationLabel("");
    setSummary("");
    setFormOpen(true);
  };

  const openEdit = (iss: GroundIssue) => {
    setEditingId(iss.id);
    setConstituencyNo(iss.constituency_no);
    setTitle(iss.title);
    setCategory(iss.category);
    setSeverity(iss.severity);
    setStatus(iss.status);
    setLocationLabel(iss.location_label);
    setSummary(iss.summary);
    setFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const payload = {
      constituency_no: constituencyNo,
      title: title.trim(),
      category,
      severity,
      status,
      location_label: locationLabel.trim(),
      summary: summary.trim(),
    };

    const ok = editingId
      ? await updateItem(editingId, payload)
      : Boolean(await createItem(payload));

    if (ok) {
      setFormOpen(false);
    }
  };

  const handleAttachEvidence = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!attachIssue || !evTitle.trim()) return;
    const created = await createEvidence({
      constituency_no: attachIssue.constituency_no,
      issue_id: attachIssue.id,
      title: evTitle.trim(),
      evidence_type: evType,
      source_url: evUrl.trim(),
      notes: evNotes.trim(),
    });
    if (created) {
      setAttachIssue(null);
      setEvTitle("");
      setEvUrl("");
      setEvNotes("");
    }
  };

  return (
    <AppShell
      sourceMode={snapshot.sourceMode}
      constituencies={snapshot.constituencies}
      counts={{
        constituencies: snapshot.constituencies.length,
        issues: issues.length,
        stories: snapshot.stories.length,
        visits: snapshot.visits.length,
        evidence: evidenceList.length,
        episodes: snapshot.episodes.length,
      }}
    >
      <div className="max-w-[1440px] mx-auto space-y-4">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#242424] pb-4">
          <div>
            <div className="font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[#ff8800]">
              Hour 3 // Ground Issues CRUD
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
              Issue Tracker
            </h1>
            <p className="text-xs sm:text-sm text-[#8a8a8a] mt-1">
              Log civic &amp; governance bottlenecks across Roads, Water,
              Education, Healthcare, Employment, and attach Evidence Vault links.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#ff8800] text-black font-mono-tech text-xs font-semibold hover:bg-[#ff9b26] transition-colors shrink-0"
          >
            <Plus className="h-4 w-4" /> Log Ground Issue
          </button>
        </div>

        {/* Category Filter Strip */}
        <div className="flex flex-wrap gap-2 font-mono-tech text-[11px]">
          <button
            type="button"
            onClick={() => setCatFilter("ALL")}
            className={`px-2.5 py-1.5 rounded border transition-colors ${
              catFilter === "ALL"
                ? "border-[#ff8800] bg-[#ff8800]/15 text-[#ff8800]"
                : "border-[#242424] bg-[#111111] text-[#9ca3af] hover:text-white"
            }`}
          >
            All ({issues.length})
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCatFilter(catFilter === cat ? "ALL" : cat)}
              className={`px-2.5 py-1.5 rounded border transition-colors ${
                catFilter === cat
                  ? "border-[#ff8800] bg-[#ff8800]/15 text-[#ff8800]"
                  : "border-[#242424] bg-[#111111] text-[#9ca3af] hover:text-white"
              }`}
            >
              {cat} ({categoryCounts[cat] ?? 0})
            </button>
          ))}
        </div>

        {/* Search + Severity + Status Filters */}
        <div className="rounded-md border border-[#242424] bg-[#111111] p-3 flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="h-3.5 w-3.5 text-[#6b7280] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search issue title, seat #, district, or location..."
              className="w-full h-9 rounded border border-[#242424] bg-[#0a0a0a] pl-9 pr-3 text-xs text-white placeholder:text-[#545454] font-mono-tech focus:outline-none focus:border-[#ff8800]"
            />
          </div>

          <select
            value={sevFilter}
            onChange={(e) => setSevFilter(e.target.value)}
            className="h-9 rounded border border-[#242424] bg-[#0a0a0a] px-2.5 text-xs text-white font-mono-tech focus:outline-none focus:border-[#ff8800]"
          >
            <option value="ALL">All Severities</option>
            {SEVERITIES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 rounded border border-[#242424] bg-[#0a0a0a] px-2.5 text-xs text-white font-mono-tech focus:outline-none focus:border-[#ff8800]"
          >
            <option value="ALL">All Statuses</option>
            {STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        {error && (
          <div className="rounded border border-[#ef4444]/40 bg-[#ef4444]/10 px-3 py-2 font-mono-tech text-xs text-[#fca5a5]">
            {error}
          </div>
        )}

        {/* Issues List */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
          {filtered.map((iss) => {
            const linkedEv = evidenceByIssue.get(iss.id) ?? [];
            return (
              <div
                key={iss.id}
                className="rounded-md border border-[#242424] bg-[#111111] p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5 font-mono-tech text-[10px]">
                      <Link
                        href={`/constituencies/${iss.constituency_no}`}
                        className="px-1.5 py-0.5 rounded bg-[#ff8800]/15 text-[#ff8800] hover:underline"
                      >
                        #{iss.constituency_no} {iss.constituency_name}
                      </Link>
                      <span className="px-1.5 py-0.5 rounded border border-[#242424] bg-[#0a0a0a] text-[#d1d5db]">
                        {iss.category}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded ${SEVERITY_STYLE[iss.severity]}`}
                      >
                        {iss.severity}
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(iss)}
                        className="p-1.5 rounded border border-[#242424] text-[#9ca3af] hover:text-white hover:border-[#ff8800]"
                        aria-label="Edit issue"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteItem(iss.id)}
                        className="p-1.5 rounded border border-[#242424] text-[#9ca3af] hover:text-[#ef4444] hover:border-[#ef4444]"
                        aria-label="Delete issue"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <h3 className="font-display text-base font-bold text-white">
                    {iss.title}
                  </h3>
                  {iss.location_label && (
                    <div className="font-mono-tech text-[11px] text-[#8a8a8a]">
                      Location: {iss.location_label} ({iss.district})
                    </div>
                  )}
                  {iss.summary && (
                    <p className="text-xs text-[#9ca3af] leading-relaxed">
                      {iss.summary}
                    </p>
                  )}
                </div>

                {/* Linked Evidence + Status Bar */}
                <div className="border-t border-[#1e1e1e] pt-3 space-y-2">
                  {linkedEv.length > 0 && (
                    <div className="space-y-1">
                      {linkedEv.map((ev) => (
                        <div
                          key={ev.id}
                          className="flex items-center justify-between gap-2 rounded border border-[#242424] bg-[#0a0a0a] px-2.5 py-1.5 text-[11px]"
                        >
                          <span className="flex items-center gap-1.5 text-[#d1d5db] truncate">
                            <Archive className="h-3 w-3 text-[#ff8800] shrink-0" />
                            <span className="font-mono-tech text-[10px] text-[#8a8a8a]">
                              [{ev.evidence_type}]
                            </span>
                            <span className="truncate">{ev.title}</span>
                          </span>
                          {ev.source_url && (
                            <a
                              href={ev.source_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[#ff8800] hover:underline shrink-0"
                            >
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setAttachIssue(iss);
                        setEvTitle("");
                        setEvUrl("");
                        setEvNotes("");
                      }}
                      className="inline-flex items-center gap-1 font-mono-tech text-[11px] text-[#9ca3af] hover:text-[#ff8800]"
                    >
                      <Archive className="h-3 w-3" /> + Attach Evidence (
                      {linkedEv.length})
                    </button>

                    <select
                      value={iss.status}
                      onChange={(e) =>
                        updateItem(iss.id, { status: e.target.value })
                      }
                      className="h-7 rounded border border-[#242424] bg-[#0a0a0a] px-2 font-mono-tech text-[11px] text-white focus:outline-none focus:border-[#ff8800]"
                    >
                      {STATUSES.map((st) => (
                        <option key={st} value={st}>
                          Status: {st}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {filtered.length === 0 && (
          <div className="rounded-md border border-[#242424] bg-[#111111] p-8 text-center text-xs font-mono-tech text-[#8a8a8a]">
            No issues match your current filters.
          </div>
        )}

        {/* Create / Edit Issue Modal */}
        {formOpen && (
          <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
            <form
              onSubmit={handleSubmit}
              className="w-full max-w-lg rounded-md border border-[#242424] bg-[#111111] p-5 space-y-3.5"
            >
              <div className="flex items-center justify-between border-b border-[#242424] pb-3">
                <h2 className="font-display text-lg font-bold text-white">
                  {editingId ? "Edit Ground Issue" : "Log New Ground Issue"}
                </h2>
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="text-[#8a8a8a] hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-1">
                <label className="font-mono-tech text-[10px] uppercase text-[#8a8a8a]">
                  Constituency
                </label>
                <ConstituencySelect
                  constituencies={snapshot.constituencies}
                  value={constituencyNo}
                  onChange={setConstituencyNo}
                />
              </div>

              <div className="space-y-1">
                <label className="font-mono-tech text-[10px] uppercase text-[#8a8a8a]">
                  Issue Title
                </label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Drinking water pipeline leak across 6 wards"
                  className="w-full h-9 rounded border border-[#242424] bg-[#0a0a0a] px-3 text-xs text-white focus:outline-none focus:border-[#ff8800]"
                />
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="space-y-1">
                  <label className="font-mono-tech text-[10px] uppercase text-[#8a8a8a]">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) =>
                      setCategory(e.target.value as IssueCategory)
                    }
                    className="w-full h-9 rounded border border-[#242424] bg-[#0a0a0a] px-2 text-xs text-white font-mono-tech"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-mono-tech text-[10px] uppercase text-[#8a8a8a]">
                    Severity
                  </label>
                  <select
                    value={severity}
                    onChange={(e) =>
                      setSeverity(e.target.value as IssueSeverity)
                    }
                    className="w-full h-9 rounded border border-[#242424] bg-[#0a0a0a] px-2 text-xs text-white font-mono-tech"
                  >
                    {SEVERITIES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-mono-tech text-[10px] uppercase text-[#8a8a8a]">
                    Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as IssueStatus)}
                    className="w-full h-9 rounded border border-[#242424] bg-[#0a0a0a] px-2 text-xs text-white font-mono-tech"
                  >
                    {STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-mono-tech text-[10px] uppercase text-[#8a8a8a]">
                  Location / Block / Gram Panchayat
                </label>
                <input
                  value={locationLabel}
                  onChange={(e) => setLocationLabel(e.target.value)}
                  placeholder="e.g., Karahal Block, Ward 14"
                  className="w-full h-9 rounded border border-[#242424] bg-[#0a0a0a] px-3 text-xs text-white focus:outline-none focus:border-[#ff8800]"
                />
              </div>

              <div className="space-y-1">
                <label className="font-mono-tech text-[10px] uppercase text-[#8a8a8a]">
                  Summary &amp; Field Observations
                </label>
                <textarea
                  rows={3}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="Ground context, affected villages, responsible department..."
                  className="w-full rounded border border-[#242424] bg-[#0a0a0a] p-2.5 text-xs text-white focus:outline-none focus:border-[#ff8800]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="px-3 py-1.5 rounded border border-[#242424] text-xs font-mono-tech text-[#9ca3af] hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-4 py-1.5 rounded bg-[#ff8800] text-black text-xs font-mono-tech font-semibold hover:bg-[#ff9b26] disabled:opacity-50"
                >
                  {editingId ? "Save Changes" : "Create Issue"}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Quick Attach Evidence Modal */}
        {attachIssue && (
          <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
            <form
              onSubmit={handleAttachEvidence}
              className="w-full max-w-md rounded-md border border-[#242424] bg-[#111111] p-5 space-y-3"
            >
              <div className="flex items-center justify-between border-b border-[#242424] pb-3">
                <div>
                  <div className="font-mono-tech text-[10px] text-[#ff8800] uppercase">
                    Attach to #{attachIssue.constituency_no}{" "}
                    {attachIssue.constituency_name}
                  </div>
                  <h2 className="font-display text-base font-bold text-white line-clamp-1">
                    {attachIssue.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setAttachIssue(null)}
                  className="text-[#8a8a8a] hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <input
                required
                value={evTitle}
                onChange={(e) => setEvTitle(e.target.value)}
                placeholder="Evidence title (e.g., RTI response PDF, News link)"
                className="w-full h-9 rounded border border-[#242424] bg-[#0a0a0a] px-3 text-xs text-white focus:outline-none focus:border-[#ff8800]"
              />
              <select
                value={evType}
                onChange={(e) => setEvType(e.target.value as EvidenceType)}
                className="w-full h-9 rounded border border-[#242424] bg-[#0a0a0a] px-2.5 text-xs text-white font-mono-tech"
              >
                <option value="Document">Document</option>
                <option value="News">News</option>
                <option value="Photo">Photo</option>
                <option value="Source">Source</option>
              </select>
              <input
                value={evUrl}
                onChange={(e) => setEvUrl(e.target.value)}
                placeholder="https://... (optional source link)"
                className="w-full h-9 rounded border border-[#242424] bg-[#0a0a0a] px-3 text-xs text-white focus:outline-none focus:border-[#ff8800]"
              />
              <textarea
                rows={2}
                value={evNotes}
                onChange={(e) => setEvNotes(e.target.value)}
                placeholder="Verification notes..."
                className="w-full rounded border border-[#242424] bg-[#0a0a0a] p-2.5 text-xs text-white focus:outline-none focus:border-[#ff8800]"
              />

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setAttachIssue(null)}
                  className="px-3 py-1.5 rounded border border-[#242424] text-xs font-mono-tech text-[#9ca3af]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded bg-[#ff8800] text-black text-xs font-mono-tech font-semibold hover:bg-[#ff9b26]"
                >
                  Save Evidence Link
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </AppShell>
  );
}
