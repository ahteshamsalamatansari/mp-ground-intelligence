"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Archive,
  Clapperboard,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { ConstituencySelect } from "@/components/ops/ConstituencySelect";
import { AppShell } from "@/components/shell/AppShell";
import { useOpsCollection } from "@/lib/hooks/useOpsCollection";
import type {
  DashboardSnapshot,
  Episode,
  EvidenceItem,
  StoryLead,
  StoryStatus,
} from "@/types/mp-intel";

interface StoryFinderViewProps {
  snapshot: DashboardSnapshot;
}

const STORY_STATUSES: StoryStatus[] = [
  "Lead",
  "Field Check",
  "Confirmed",
  "Greenlit",
];

const PRIORITIES: StoryLead["priority"][] = ["Normal", "High", "Urgent"];

const PRIORITY_STYLE: Record<StoryLead["priority"], string> = {
  Normal: "bg-[#262626] text-[#9ca3af]",
  High: "bg-[#38bdf8]/15 text-[#38bdf8]",
  Urgent: "bg-[#ff8800]/15 text-[#ff8800]",
};

export function StoryFinderView({ snapshot }: StoryFinderViewProps) {
  const { items: stories, busy, error, createItem, updateItem, deleteItem } =
    useOpsCollection<StoryLead>(
      "stories",
      snapshot.stories,
      snapshot.sourceMode,
      snapshot.constituencies
    );

  const { items: episodes, createItem: createEpisode } =
    useOpsCollection<Episode>(
      "episodes",
      snapshot.episodes,
      snapshot.sourceMode,
      snapshot.constituencies
    );

  const { items: evidenceList } = useOpsCollection<EvidenceItem>(
    "evidence",
    snapshot.evidence,
    snapshot.sourceMode,
    snapshot.constituencies
  );

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [priorityFilter, setPriorityFilter] = useState("ALL");
  const [promotedNotice, setPromotedNotice] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [constituencyNo, setConstituencyNo] = useState<number>(2);
  const [title, setTitle] = useState("");
  const [angle, setAngle] = useState("");
  const [sourceContact, setSourceContact] = useState("");
  const [priority, setPriority] = useState<StoryLead["priority"]>("High");
  const [status, setStatus] = useState<StoryStatus>("Lead");

  const promotedStoryIds = useMemo(() => {
    const set = new Set<string>();
    for (const ep of episodes) {
      if (ep.story_id) set.add(ep.story_id);
    }
    return set;
  }, [episodes]);

  const evidenceByStory = useMemo(() => {
    const map = new Map<string, EvidenceItem[]>();
    for (const ev of evidenceList) {
      if (!ev.story_id) continue;
      const arr = map.get(ev.story_id) ?? [];
      arr.push(ev);
      map.set(ev.story_id, arr);
    }
    return map;
  }, [evidenceList]);

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const st of stories) {
      counts[st.status] = (counts[st.status] || 0) + 1;
    }
    return counts;
  }, [stories]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return stories.filter((st) => {
      if (statusFilter !== "ALL" && st.status !== statusFilter) return false;
      if (priorityFilter !== "ALL" && st.priority !== priorityFilter)
        return false;
      if (!q) return true;
      return (
        st.title.toLowerCase().includes(q) ||
        st.angle.toLowerCase().includes(q) ||
        st.constituency_name.toLowerCase().includes(q) ||
        st.source_contact.toLowerCase().includes(q) ||
        String(st.constituency_no) === q
      );
    });
  }, [stories, query, statusFilter, priorityFilter]);

  const openCreate = () => {
    setEditingId(null);
    setConstituencyNo(2);
    setTitle("");
    setAngle("");
    setSourceContact("");
    setPriority("High");
    setStatus("Lead");
    setFormOpen(true);
  };

  const openEdit = (st: StoryLead) => {
    setEditingId(st.id);
    setConstituencyNo(st.constituency_no);
    setTitle(st.title);
    setAngle(st.angle);
    setSourceContact(st.source_contact);
    setPriority(st.priority);
    setStatus(st.status);
    setFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const payload = {
      constituency_no: constituencyNo,
      title: title.trim(),
      angle: angle.trim(),
      source_contact: sourceContact.trim(),
      priority,
      status,
    };

    const ok = editingId
      ? await updateItem(editingId, payload)
      : Boolean(await createItem(payload));
    if (ok) setFormOpen(false);
  };

  const handlePromoteToEpisode = async (st: StoryLead) => {
    const ep = await createEpisode({
      constituency_no: st.constituency_no,
      story_id: st.id,
      title: st.title,
      stage: "Research",
      assignee: "Editorial Desk",
      script_notes: st.angle,
      target_publish_date: new Date(Date.now() + 7 * 86400000)
        .toISOString()
        .slice(0, 10),
    });
    if (ep) {
      if (st.status !== "Greenlit") {
        await updateItem(st.id, { status: "Greenlit" });
      }
      setPromotedNotice(
        `Promoted "${st.title}" to Episode Pipeline (Research stage).`
      );
      setTimeout(() => setPromotedNotice(null), 4000);
    }
  };

  return (
    <AppShell
      sourceMode={snapshot.sourceMode}
      constituencies={snapshot.constituencies}
      counts={{
        constituencies: snapshot.constituencies.length,
        issues: snapshot.issues.length,
        stories: stories.length,
        visits: snapshot.visits.length,
        evidence: evidenceList.length,
        episodes: episodes.length,
      }}
    >
      <div className="max-w-[1440px] mx-auto space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#242424] pb-4">
          <div>
            <div className="font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[#ff8800]">
              Hour 3 // Story Finder &amp; Editorial Leads
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
              Story Finder
            </h1>
            <p className="text-xs sm:text-sm text-[#8a8a8a] mt-1">
              Store local ground angles, track field verification, link
              evidence, and promote greenlit stories straight into the Episode
              Pipeline.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#ff8800] text-black font-mono-tech text-xs font-semibold hover:bg-[#ff9b26] transition-colors shrink-0"
          >
            <Plus className="h-4 w-4" /> Add Story Lead
          </button>
        </div>

        {/* Status Funnel Strip */}
        <div className="flex flex-wrap gap-2 font-mono-tech text-[11px]">
          <button
            type="button"
            onClick={() => setStatusFilter("ALL")}
            className={`px-2.5 py-1.5 rounded border ${
              statusFilter === "ALL"
                ? "border-[#ff8800] bg-[#ff8800]/15 text-[#ff8800]"
                : "border-[#242424] bg-[#111111] text-[#9ca3af] hover:text-white"
            }`}
          >
            All Leads ({stories.length})
          </button>
          {STORY_STATUSES.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() =>
                setStatusFilter(statusFilter === st ? "ALL" : st)
              }
              className={`px-2.5 py-1.5 rounded border ${
                statusFilter === st
                  ? "border-[#ff8800] bg-[#ff8800]/15 text-[#ff8800]"
                  : "border-[#242424] bg-[#111111] text-[#9ca3af] hover:text-white"
              }`}
            >
              {st} ({statusCounts[st] ?? 0})
            </button>
          ))}
        </div>

        {/* Search + Priority Filter */}
        <div className="rounded-md border border-[#242424] bg-[#111111] p-3 flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="h-3.5 w-3.5 text-[#6b7280] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search story title, angle, seat, or stringer contact..."
              className="w-full h-9 rounded border border-[#242424] bg-[#0a0a0a] pl-9 pr-3 text-xs text-white placeholder:text-[#545454] font-mono-tech focus:outline-none focus:border-[#ff8800]"
            />
          </div>
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="h-9 rounded border border-[#242424] bg-[#0a0a0a] px-2.5 text-xs text-white font-mono-tech focus:outline-none focus:border-[#ff8800]"
          >
            <option value="ALL">All Priorities</option>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        {promotedNotice && (
          <div className="rounded border border-[#22c55e]/40 bg-[#22c55e]/10 px-3 py-2 font-mono-tech text-xs text-[#86efac] flex items-center justify-between">
            <span>{promotedNotice}</span>
            <Link href="/pipeline" className="underline text-white">
              View Pipeline →
            </Link>
          </div>
        )}

        {error && (
          <div className="rounded border border-[#ef4444]/40 bg-[#ef4444]/10 px-3 py-2 font-mono-tech text-xs text-[#fca5a5]">
            {error}
          </div>
        )}

        {/* Stories Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
          {filtered.map((st) => {
            const linkedEv = evidenceByStory.get(st.id) ?? [];
            const alreadyPromoted = promotedStoryIds.has(st.id);
            return (
              <div
                key={st.id}
                className="rounded-md border border-[#242424] bg-[#111111] p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5 font-mono-tech text-[10px]">
                      <Link
                        href={`/constituencies/${st.constituency_no}`}
                        className="px-1.5 py-0.5 rounded bg-[#ff8800]/15 text-[#ff8800] hover:underline"
                      >
                        #{st.constituency_no} {st.constituency_name}
                      </Link>
                      <span
                        className={`px-1.5 py-0.5 rounded ${PRIORITY_STYLE[st.priority]}`}
                      >
                        {st.priority}
                      </span>
                      <span className="px-1.5 py-0.5 rounded border border-[#242424] bg-[#0a0a0a] text-[#d1d5db]">
                        {st.status}
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(st)}
                        className="p-1.5 rounded border border-[#242424] text-[#9ca3af] hover:text-white hover:border-[#ff8800]"
                        aria-label="Edit story"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteItem(st.id)}
                        className="p-1.5 rounded border border-[#242424] text-[#9ca3af] hover:text-[#ef4444] hover:border-[#ef4444]"
                        aria-label="Delete story"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <h3 className="font-display text-base font-bold text-white flex items-start gap-1.5">
                    <Sparkles className="h-4 w-4 text-[#ff8800] shrink-0 mt-0.5" />
                    <span>{st.title}</span>
                  </h3>
                  {st.angle && (
                    <p className="text-xs text-[#9ca3af] leading-relaxed">
                      {st.angle}
                    </p>
                  )}
                  {st.source_contact && (
                    <div className="font-mono-tech text-[11px] text-[#6b7280]">
                      Source / Stringer: {st.source_contact}
                    </div>
                  )}
                </div>

                <div className="border-t border-[#1e1e1e] pt-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3 font-mono-tech text-[11px]">
                    <span className="inline-flex items-center gap-1 text-[#8a8a8a]">
                      <Archive className="h-3 w-3 text-[#ff8800]" />
                      {linkedEv.length} Evidence
                    </span>
                    <select
                      value={st.status}
                      onChange={(e) =>
                        updateItem(st.id, { status: e.target.value })
                      }
                      className="h-7 rounded border border-[#242424] bg-[#0a0a0a] px-2 text-[11px] text-white focus:outline-none focus:border-[#ff8800]"
                    >
                      {STORY_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="button"
                    disabled={alreadyPromoted || busy}
                    onClick={() => handlePromoteToEpisode(st)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded font-mono-tech text-[11px] border transition-colors ${
                      alreadyPromoted
                        ? "border-[#22c55e]/40 bg-[#22c55e]/10 text-[#22c55e] cursor-default"
                        : "border-[#ff8800]/50 bg-[#ff8800]/10 text-[#ff8800] hover:bg-[#ff8800] hover:text-black"
                    }`}
                  >
                    <Clapperboard className="h-3 w-3" />
                    {alreadyPromoted ? "In Episode Pipeline" : "Promote to Episode"}
                  </button>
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
                  {editingId ? "Edit Story Lead" : "Add Story Lead"}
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
                  Story Headline / Working Title
                </label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Why Sailana youth mobilized behind BAP"
                  className="w-full h-9 rounded border border-[#242424] bg-[#0a0a0a] px-3 text-xs text-white focus:outline-none focus:border-[#ff8800]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="font-mono-tech text-[10px] uppercase text-[#8a8a8a]">
                    Priority
                  </label>
                  <select
                    value={priority}
                    onChange={(e) =>
                      setPriority(e.target.value as StoryLead["priority"])
                    }
                    className="w-full h-9 rounded border border-[#242424] bg-[#0a0a0a] px-2 text-xs text-white font-mono-tech"
                  >
                    {PRIORITIES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-mono-tech text-[10px] uppercase text-[#8a8a8a]">
                    Stage
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as StoryStatus)}
                    className="w-full h-9 rounded border border-[#242424] bg-[#0a0a0a] px-2 text-xs text-white font-mono-tech"
                  >
                    {STORY_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-mono-tech text-[10px] uppercase text-[#8a8a8a]">
                  Source / Local Contact
                </label>
                <input
                  value={sourceContact}
                  onChange={(e) => setSourceContact(e.target.value)}
                  placeholder="Stringer, community leader, or RTI contact"
                  className="w-full h-9 rounded border border-[#242424] bg-[#0a0a0a] px-3 text-xs text-white focus:outline-none focus:border-[#ff8800]"
                />
              </div>

              <div className="space-y-1">
                <label className="font-mono-tech text-[10px] uppercase text-[#8a8a8a]">
                  Editorial Angle &amp; Hook
                </label>
                <textarea
                  rows={3}
                  value={angle}
                  onChange={(e) => setAngle(e.target.value)}
                  placeholder="What makes this local story compelling on camera?"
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
                  {editingId ? "Save Changes" : "Save Story Lead"}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </AppShell>
  );
}
