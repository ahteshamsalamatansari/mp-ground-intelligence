"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Archive,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Link2,
  Newspaper,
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
  StoryLead,
} from "@/types/mp-intel";

interface EvidenceVaultViewProps {
  snapshot: DashboardSnapshot;
}

const EVIDENCE_TYPES: EvidenceType[] = ["News", "Document", "Photo", "Source"];

const TYPE_ICON: Record<EvidenceType, typeof Newspaper> = {
  News: Newspaper,
  Document: FileText,
  Photo: ImageIcon,
  Source: Link2,
};

export function EvidenceVaultView({ snapshot }: EvidenceVaultViewProps) {
  const { items: evidence, busy, error, createItem, updateItem, deleteItem } =
    useOpsCollection<EvidenceItem>(
      "evidence",
      snapshot.evidence,
      snapshot.sourceMode,
      snapshot.constituencies
    );

  const { items: issues } = useOpsCollection<GroundIssue>(
    "issues",
    snapshot.issues,
    snapshot.sourceMode,
    snapshot.constituencies
  );

  const { items: stories } = useOpsCollection<StoryLead>(
    "stories",
    snapshot.stories,
    snapshot.sourceMode,
    snapshot.constituencies
  );

  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [constituencyNo, setConstituencyNo] = useState<number>(1);
  const [title, setTitle] = useState("");
  const [evidenceType, setEvidenceType] = useState<EvidenceType>("Document");
  const [sourceUrl, setSourceUrl] = useState("");
  const [notes, setNotes] = useState("");
  const [issueId, setIssueId] = useState<string>("");
  const [storyId, setStoryId] = useState<string>("");

  const issueById = useMemo(
    () => new Map(issues.map((i) => [i.id, i])),
    [issues]
  );
  const storyById = useMemo(
    () => new Map(stories.map((s) => [s.id, s])),
    [stories]
  );

  const typeCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const ev of evidence) {
      counts[ev.evidence_type] = (counts[ev.evidence_type] || 0) + 1;
    }
    return counts;
  }, [evidence]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return evidence.filter((ev) => {
      if (typeFilter !== "ALL" && ev.evidence_type !== typeFilter) return false;
      if (!q) return true;
      return (
        ev.title.toLowerCase().includes(q) ||
        ev.notes.toLowerCase().includes(q) ||
        ev.constituency_name.toLowerCase().includes(q) ||
        ev.source_url.toLowerCase().includes(q) ||
        String(ev.constituency_no) === q
      );
    });
  }, [evidence, query, typeFilter]);

  const openCreate = () => {
    setEditingId(null);
    setConstituencyNo(1);
    setTitle("");
    setEvidenceType("Document");
    setSourceUrl("");
    setNotes("");
    setIssueId("");
    setStoryId("");
    setFormOpen(true);
  };

  const openEdit = (ev: EvidenceItem) => {
    setEditingId(ev.id);
    setConstituencyNo(ev.constituency_no);
    setTitle(ev.title);
    setEvidenceType(ev.evidence_type);
    setSourceUrl(ev.source_url);
    setNotes(ev.notes);
    setIssueId(ev.issue_id ?? "");
    setStoryId(ev.story_id ?? "");
    setFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const payload = {
      constituency_no: constituencyNo,
      title: title.trim(),
      evidence_type: evidenceType,
      source_url: sourceUrl.trim(),
      notes: notes.trim(),
      issue_id: issueId || null,
      story_id: storyId || null,
    };

    const ok = editingId
      ? await updateItem(editingId, payload)
      : Boolean(await createItem(payload));
    if (ok) setFormOpen(false);
  };

  return (
    <AppShell
      sourceMode={snapshot.sourceMode}
      constituencies={snapshot.constituencies}
      counts={{
        constituencies: snapshot.constituencies.length,
        issues: issues.length,
        stories: stories.length,
        visits: snapshot.visits.length,
        evidence: evidence.length,
        episodes: snapshot.episodes.length,
      }}
    >
      <div className="max-w-[1440px] mx-auto space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#242424] pb-4">
          <div>
            <div className="font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[#ff8800]">
              Hour 3 // Verification Archive
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
              Evidence Vault
            </h1>
            <p className="text-xs sm:text-sm text-[#8a8a8a] mt-1">
              Save news articles, RTI/tender PDFs, field photos, and primary
              sources linked to constituencies, issues, and story leads.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#ff8800] text-black font-mono-tech text-xs font-semibold hover:bg-[#ff9b26] transition-colors shrink-0"
          >
            <Plus className="h-4 w-4" /> Add Evidence Item
          </button>
        </div>

        {/* Type Filter Tabs */}
        <div className="flex flex-wrap gap-2 font-mono-tech text-[11px]">
          <button
            type="button"
            onClick={() => setTypeFilter("ALL")}
            className={`px-2.5 py-1.5 rounded border ${
              typeFilter === "ALL"
                ? "border-[#ff8800] bg-[#ff8800]/15 text-[#ff8800]"
                : "border-[#242424] bg-[#111111] text-[#9ca3af] hover:text-white"
            }`}
          >
            All ({evidence.length})
          </button>
          {EVIDENCE_TYPES.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTypeFilter(typeFilter === t ? "ALL" : t)}
              className={`px-2.5 py-1.5 rounded border ${
                typeFilter === t
                  ? "border-[#ff8800] bg-[#ff8800]/15 text-[#ff8800]"
                  : "border-[#242424] bg-[#111111] text-[#9ca3af] hover:text-white"
              }`}
            >
              {t} ({typeCounts[t] ?? 0})
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="rounded-md border border-[#242424] bg-[#111111] p-3">
          <div className="relative">
            <Search className="h-3.5 w-3.5 text-[#6b7280] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search evidence title, notes, seat #, or URL..."
              className="w-full h-9 rounded border border-[#242424] bg-[#0a0a0a] pl-9 pr-3 text-xs text-white placeholder:text-[#545454] font-mono-tech focus:outline-none focus:border-[#ff8800]"
            />
          </div>
        </div>

        {error && (
          <div className="rounded border border-[#ef4444]/40 bg-[#ef4444]/10 px-3 py-2 font-mono-tech text-xs text-[#fca5a5]">
            {error}
          </div>
        )}

        {/* Vault Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {filtered.map((ev) => {
            const Icon = TYPE_ICON[ev.evidence_type] || Archive;
            const linkedIssue = ev.issue_id ? issueById.get(ev.issue_id) : null;
            const linkedStory = ev.story_id ? storyById.get(ev.story_id) : null;

            return (
              <div
                key={ev.id}
                className="rounded-md border border-[#242424] bg-[#111111] p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5 font-mono-tech text-[10px]">
                      <Link
                        href={`/constituencies/${ev.constituency_no}`}
                        className="px-1.5 py-0.5 rounded bg-[#ff8800]/15 text-[#ff8800] hover:underline"
                      >
                        #{ev.constituency_no} {ev.constituency_name}
                      </Link>
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-[#242424] bg-[#0a0a0a] text-[#d1d5db]">
                        <Icon className="h-3 w-3 text-[#ff8800]" />
                        {ev.evidence_type}
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(ev)}
                        className="p-1.5 rounded border border-[#242424] text-[#9ca3af] hover:text-white hover:border-[#ff8800]"
                        aria-label="Edit evidence"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteItem(ev.id)}
                        className="p-1.5 rounded border border-[#242424] text-[#9ca3af] hover:text-[#ef4444] hover:border-[#ef4444]"
                        aria-label="Delete evidence"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <h3 className="font-display text-sm font-bold text-white">
                    {ev.title}
                  </h3>
                  {ev.notes && (
                    <p className="text-xs text-[#9ca3af] leading-relaxed">
                      {ev.notes}
                    </p>
                  )}

                  {(linkedIssue || linkedStory) && (
                    <div className="space-y-1 pt-1 font-mono-tech text-[10px]">
                      {linkedIssue && (
                        <div className="rounded border border-[#242424] bg-[#0a0a0a] px-2 py-1 text-[#eab308] truncate">
                          Issue: {linkedIssue.title}
                        </div>
                      )}
                      {linkedStory && (
                        <div className="rounded border border-[#242424] bg-[#0a0a0a] px-2 py-1 text-[#38bdf8] truncate">
                          Story: {linkedStory.title}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="border-t border-[#1e1e1e] pt-2.5 flex items-center justify-between font-mono-tech text-[10px] text-[#6b7280]">
                  <span>{ev.captured_at.slice(0, 10)}</span>
                  {ev.source_url ? (
                    <a
                      href={ev.source_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#ff8800] hover:underline"
                    >
                      Open Source <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : (
                    <span>No URL attached</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Create / Edit Modal */}
        {formOpen && (
          <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
            <form
              onSubmit={handleSubmit}
              className="w-full max-w-lg rounded-md border border-[#242424] bg-[#111111] p-5 space-y-3.5"
            >
              <div className="flex items-center justify-between border-b border-[#242424] pb-3">
                <h2 className="font-display text-lg font-bold text-white">
                  {editingId ? "Edit Evidence Item" : "Add Evidence Item"}
                </h2>
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="text-[#8a8a8a] hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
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
                    Evidence Type
                  </label>
                  <select
                    value={evidenceType}
                    onChange={(e) =>
                      setEvidenceType(e.target.value as EvidenceType)
                    }
                    className="w-full h-9 rounded border border-[#242424] bg-[#0a0a0a] px-2.5 text-xs text-white font-mono-tech"
                  >
                    {EVIDENCE_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-mono-tech text-[10px] uppercase text-[#8a8a8a]">
                  Title
                </label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., RTI reply on PHC staffing or Local news clipping"
                  className="w-full h-9 rounded border border-[#242424] bg-[#0a0a0a] px-3 text-xs text-white focus:outline-none focus:border-[#ff8800]"
                />
              </div>

              <div className="space-y-1">
                <label className="font-mono-tech text-[10px] uppercase text-[#8a8a8a]">
                  Source URL
                </label>
                <input
                  value={sourceUrl}
                  onChange={(e) => setSourceUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full h-9 rounded border border-[#242424] bg-[#0a0a0a] px-3 text-xs text-white focus:outline-none focus:border-[#ff8800]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="font-mono-tech text-[10px] uppercase text-[#8a8a8a]">
                    Link to Issue (Optional)
                  </label>
                  <select
                    value={issueId}
                    onChange={(e) => setIssueId(e.target.value)}
                    className="w-full h-9 rounded border border-[#242424] bg-[#0a0a0a] px-2 text-xs text-white font-mono-tech"
                  >
                    <option value="">None</option>
                    {issues.map((iss) => (
                      <option key={iss.id} value={iss.id}>
                        #{iss.constituency_no} {iss.title.slice(0, 32)}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-mono-tech text-[10px] uppercase text-[#8a8a8a]">
                    Link to Story (Optional)
                  </label>
                  <select
                    value={storyId}
                    onChange={(e) => setStoryId(e.target.value)}
                    className="w-full h-9 rounded border border-[#242424] bg-[#0a0a0a] px-2 text-xs text-white font-mono-tech"
                  >
                    <option value="">None</option>
                    {stories.map((st) => (
                      <option key={st.id} value={st.id}>
                        #{st.constituency_no} {st.title.slice(0, 32)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-mono-tech text-[10px] uppercase text-[#8a8a8a]">
                  Verification Notes
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Context, date, credibility check..."
                  className="w-full rounded border border-[#242424] bg-[#0a0a0a] p-2.5 text-xs text-white focus:outline-none focus:border-[#ff8800]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="px-3 py-1.5 rounded border border-[#242424] text-xs font-mono-tech text-[#9ca3af]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-4 py-1.5 rounded bg-[#ff8800] text-black text-xs font-mono-tech font-semibold hover:bg-[#ff9b26]"
                >
                  {editingId ? "Save Changes" : "Save Evidence"}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </AppShell>
  );
}
