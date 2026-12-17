"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Kanban,
  List,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  User,
  X,
} from "lucide-react";
import { ConstituencySelect } from "@/components/ops/ConstituencySelect";
import { AppShell } from "@/components/shell/AppShell";
import { useOpsCollection } from "@/lib/hooks/useOpsCollection";
import type {
  DashboardSnapshot,
  Episode,
  EpisodeStage,
  GroundIssue,
  StoryLead,
} from "@/types/mp-intel";

interface EpisodePipelineViewProps {
  snapshot: DashboardSnapshot;
}

const STAGES: EpisodeStage[] = [
  "Research",
  "Script",
  "Shoot",
  "Edit",
  "Published",
];

const STAGE_ACCENT: Record<EpisodeStage, string> = {
  Research: "#8a8a8a",
  Script: "#38bdf8",
  Shoot: "#eab308",
  Edit: "#ff8800",
  Published: "#22c55e",
};

export function EpisodePipelineView({ snapshot }: EpisodePipelineViewProps) {
  const { items: episodes, busy, error, createItem, updateItem, deleteItem } =
    useOpsCollection<Episode>(
      "episodes",
      snapshot.episodes,
      snapshot.sourceMode,
      snapshot.constituencies
    );

  const { items: stories } = useOpsCollection<StoryLead>(
    "stories",
    snapshot.stories,
    snapshot.sourceMode,
    snapshot.constituencies
  );

  const { items: issues } = useOpsCollection<GroundIssue>(
    "issues",
    snapshot.issues,
    snapshot.sourceMode,
    snapshot.constituencies
  );

  const [query, setQuery] = useState("");
  const [assigneeFilter, setAssigneeFilter] = useState("ALL");
  const [viewMode, setViewMode] = useState<"kanban" | "list">("kanban");
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<EpisodeStage | null>(null);

  // Modal state
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [constituencyNo, setConstituencyNo] = useState<number>(1);
  const [storyId, setStoryId] = useState<string>("");
  const [title, setTitle] = useState("");
  const [stage, setStage] = useState<EpisodeStage>("Research");
  const [assignee, setAssignee] = useState("Editorial Desk");
  const [targetDate, setTargetDate] = useState("2026-12-28");
  const [scriptNotes, setScriptNotes] = useState("");
  const [aiBusy, setAiBusy] = useState(false);
  const [aiProvider, setAiProvider] = useState<string | null>(null);

  const assignees = useMemo(() => {
    const set = new Set<string>();
    episodes.forEach((ep) => {
      if (ep.assignee) set.add(ep.assignee);
    });
    return Array.from(set).sort();
  }, [episodes]);

  const storyById = useMemo(
    () => new Map(stories.map((s) => [s.id, s])),
    [stories]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return episodes.filter((ep) => {
      if (assigneeFilter !== "ALL" && ep.assignee !== assigneeFilter)
        return false;
      if (!q) return true;
      return (
        ep.title.toLowerCase().includes(q) ||
        ep.constituency_name.toLowerCase().includes(q) ||
        ep.assignee.toLowerCase().includes(q) ||
        (ep.script_notes ?? "").toLowerCase().includes(q) ||
        String(ep.constituency_no) === q
      );
    });
  }, [episodes, query, assigneeFilter]);

  const byStage = useMemo(() => {
    const map: Record<EpisodeStage, Episode[]> = {
      Research: [],
      Script: [],
      Shoot: [],
      Edit: [],
      Published: [],
    };
    for (const ep of filtered) {
      map[ep.stage].push(ep);
    }
    return map;
  }, [filtered]);

  const openCreate = (defaultStage: EpisodeStage = "Research") => {
    setEditingId(null);
    setConstituencyNo(1);
    setStoryId("");
    setTitle("");
    setStage(defaultStage);
    setAssignee("Editorial Desk");
    setTargetDate(
      new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)
    );
    setScriptNotes("");
    setAiProvider(null);
    setFormOpen(true);
  };

  const openEdit = (ep: Episode) => {
    setEditingId(ep.id);
    setConstituencyNo(ep.constituency_no);
    setStoryId(ep.story_id ?? "");
    setTitle(ep.title);
    setStage(ep.stage);
    setAssignee(ep.assignee);
    setTargetDate(ep.target_publish_date || "");
    setScriptNotes(ep.script_notes ?? "");
    setAiProvider(null);
    setFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const payload = {
      constituency_no: constituencyNo,
      story_id: storyId || null,
      title: title.trim(),
      stage,
      assignee: assignee.trim() || "Editorial Desk",
      target_publish_date: targetDate || null,
      script_notes: scriptNotes.trim(),
    };

    const ok = editingId
      ? await updateItem(editingId, payload)
      : Boolean(await createItem(payload));
    if (ok) setFormOpen(false);
  };

  const moveStage = async (ep: Episode, newStage: EpisodeStage) => {
    if (ep.stage === newStage) return;
    await updateItem(ep.id, { stage: newStage });
  };

  const handleGenerateBrief = async () => {
    setAiBusy(true);
    setAiProvider(null);
    try {
      const linkedStory = storyId ? storyById.get(storyId) : null;
      const seatIssues = issues
        .filter((i) => i.constituency_no === constituencyNo)
        .map((i) => `${i.category}: ${i.title}`);

      const res = await fetch("/api/ai/script-brief", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          constituency_no: constituencyNo,
          title: title || "Constituency Ground Episode",
          angle: linkedStory?.angle ?? "",
          issues: seatIssues,
        }),
      });
      const data = (await res.json()) as {
        outline?: string;
        provider?: string;
      };
      if (data.outline) {
        setScriptNotes(data.outline);
        setAiProvider(data.provider ?? null);
      }
    } finally {
      setAiBusy(false);
    }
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
        evidence: snapshot.evidence.length,
        episodes: episodes.length,
      }}
    >
      <div className="max-w-[1440px] mx-auto space-y-4">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#242424] pb-4">
          <div>
            <div className="font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[#ff8800]">
              Hour 5 // Research → Script → Shoot → Edit → Published
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
              Episode Pipeline
            </h1>
            <p className="text-xs sm:text-sm text-[#8a8a8a] mt-1">
              Drag episodes across production stages, link stories, and
              generate constituency script briefs.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setViewMode("kanban")}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-md border font-mono-tech text-xs ${
                viewMode === "kanban"
                  ? "border-[#ff8800] bg-[#ff8800]/15 text-white"
                  : "border-[#242424] bg-[#111111] text-[#8a8a8a]"
              }`}
            >
              <Kanban className="h-3.5 w-3.5" /> Board
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-md border font-mono-tech text-xs ${
                viewMode === "list"
                  ? "border-[#ff8800] bg-[#ff8800]/15 text-white"
                  : "border-[#242424] bg-[#111111] text-[#8a8a8a]"
              }`}
            >
              <List className="h-3.5 w-3.5" /> List
            </button>
            <button
              type="button"
              onClick={() => openCreate("Research")}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#ff8800] text-black font-mono-tech text-xs font-semibold hover:bg-[#ff9b26] transition-colors"
            >
              <Plus className="h-4 w-4" /> New Episode
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="rounded-md border border-[#242424] bg-[#111111] p-3 flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="h-3.5 w-3.5 text-[#6b7280] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search episode title, seat #, assignee, or script notes..."
              className="w-full h-9 rounded border border-[#242424] bg-[#0a0a0a] pl-9 pr-3 text-xs text-white placeholder:text-[#545454] font-mono-tech focus:outline-none focus:border-[#ff8800]"
            />
          </div>
          <select
            value={assigneeFilter}
            onChange={(e) => setAssigneeFilter(e.target.value)}
            className="h-9 rounded border border-[#242424] bg-[#0a0a0a] px-2.5 text-xs text-white font-mono-tech focus:outline-none focus:border-[#ff8800]"
          >
            <option value="ALL">All Units / Assignees</option>
            {assignees.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </div>

        {error && (
          <div className="rounded border border-[#ef4444]/40 bg-[#ef4444]/10 px-3 py-2 font-mono-tech text-xs text-[#fca5a5]">
            {error}
          </div>
        )}

        {/* KANBAN BOARD */}
        {viewMode === "kanban" ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3">
            {STAGES.map((st, stageIdx) => {
              const items = byStage[st];
              const accent = STAGE_ACCENT[st];
              const isDropTarget = dragOverStage === st;

              return (
                <div
                  key={st}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOverStage(st);
                  }}
                  onDragLeave={() => setDragOverStage(null)}
                  onDrop={async (e) => {
                    e.preventDefault();
                    setDragOverStage(null);
                    const id =
                      draggedId || e.dataTransfer.getData("text/plain");
                    const ep = episodes.find((x) => x.id === id);
                    if (ep) await moveStage(ep, st);
                    setDraggedId(null);
                  }}
                  className={`rounded-md border p-3 flex flex-col gap-3 min-h-[420px] transition-colors ${
                    isDropTarget
                      ? "border-[#ff8800] bg-[#ff8800]/5"
                      : "border-[#242424] bg-[#0a0a0a]"
                  }`}
                >
                  {/* Column Header */}
                  <div className="flex items-center justify-between border-b border-[#1f1f1f] pb-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: accent }}
                      />
                      <span className="font-display text-xs font-bold uppercase tracking-wider text-white">
                        {st}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono-tech text-[11px] px-1.5 py-0.5 rounded bg-[#161616] text-[#9ca3af]">
                        {items.length}
                      </span>
                      <button
                        type="button"
                        onClick={() => openCreate(st)}
                        className="p-0.5 text-[#6b7280] hover:text-[#ff8800]"
                        aria-label={`Add episode to ${st}`}
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Episode Cards */}
                  <div className="space-y-2.5 flex-1">
                    {items.map((ep) => (
                      <div
                        key={ep.id}
                        draggable
                        onDragStart={(e) => {
                          setDraggedId(ep.id);
                          e.dataTransfer.setData("text/plain", ep.id);
                        }}
                        onDragEnd={() => {
                          setDraggedId(null);
                          setDragOverStage(null);
                        }}
                        className="rounded border border-[#242424] bg-[#111111] p-3 space-y-2 hover:border-[#3a3a3a] cursor-grab active:cursor-grabbing"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <Link
                            href={`/constituencies/${ep.constituency_no}`}
                            className="font-mono-tech text-[10px] px-1.5 py-0.5 rounded bg-[#ff8800]/15 text-[#ff8800] hover:underline truncate"
                          >
                            #{ep.constituency_no} {ep.constituency_name}
                          </Link>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => openEdit(ep)}
                              className="p-1 text-[#6b7280] hover:text-white"
                              aria-label="Edit episode"
                            >
                              <Pencil className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteItem(ep.id)}
                              className="p-1 text-[#6b7280] hover:text-[#ef4444]"
                              aria-label="Delete episode"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        </div>

                        <h3 className="text-xs font-semibold text-white leading-snug">
                          {ep.title}
                        </h3>

                        {ep.script_notes && (
                          <p className="text-[11px] text-[#8a8a8a] line-clamp-2 leading-relaxed">
                            {ep.script_notes}
                          </p>
                        )}

                        <div className="flex items-center justify-between font-mono-tech text-[10px] text-[#6b7280] pt-1 border-t border-[#1c1c1c]">
                          <span className="inline-flex items-center gap-1 truncate">
                            <User className="h-2.5 w-2.5" />
                            {ep.assignee}
                          </span>
                          {ep.target_publish_date && (
                            <span className="inline-flex items-center gap-1 shrink-0">
                              <Calendar className="h-2.5 w-2.5" />
                              {ep.target_publish_date}
                            </span>
                          )}
                        </div>

                        {/* Quick Stepper Controls */}
                        <div className="flex items-center justify-between pt-1">
                          <button
                            type="button"
                            disabled={stageIdx === 0}
                            onClick={() =>
                              moveStage(ep, STAGES[stageIdx - 1])
                            }
                            className="inline-flex items-center gap-0.5 font-mono-tech text-[10px] text-[#8a8a8a] hover:text-white disabled:opacity-25"
                          >
                            <ArrowLeft className="h-3 w-3" /> Prev
                          </button>
                          <button
                            type="button"
                            disabled={stageIdx === STAGES.length - 1}
                            onClick={() =>
                              moveStage(ep, STAGES[stageIdx + 1])
                            }
                            className="inline-flex items-center gap-0.5 font-mono-tech text-[10px] text-[#ff8800] hover:underline disabled:opacity-25"
                          >
                            Next <ArrowRight className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* LIST VIEW */
          <div className="rounded-md border border-[#242424] bg-[#111111] overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-[#0a0a0a] font-mono-tech text-[10px] uppercase tracking-wider text-[#8a8a8a] border-b border-[#242424]">
                <tr>
                  <th className="py-2.5 px-3">Episode</th>
                  <th className="py-2.5 px-3">Constituency</th>
                  <th className="py-2.5 px-3">Stage</th>
                  <th className="py-2.5 px-3">Unit / Assignee</th>
                  <th className="py-2.5 px-3">Target Publish</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1a1a1a]">
                {filtered.map((ep) => (
                  <tr key={ep.id} className="hover:bg-[#161616]">
                    <td className="py-2.5 px-3 font-medium text-white">
                      {ep.title}
                    </td>
                    <td className="py-2.5 px-3">
                      <Link
                        href={`/constituencies/${ep.constituency_no}`}
                        className="font-mono-tech text-[#ff8800] hover:underline"
                      >
                        #{ep.constituency_no} {ep.constituency_name}
                      </Link>
                    </td>
                    <td className="py-2.5 px-3">
                      <select
                        value={ep.stage}
                        onChange={(e) =>
                          moveStage(ep, e.target.value as EpisodeStage)
                        }
                        className="h-7 rounded border border-[#242424] bg-[#0a0a0a] px-2 font-mono-tech text-[11px] text-white"
                      >
                        {STAGES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2.5 px-3 text-[#d1d5db]">
                      {ep.assignee}
                    </td>
                    <td className="py-2.5 px-3 font-mono-tech text-[#9ca3af]">
                      {ep.target_publish_date || "—"}
                    </td>
                    <td className="py-2.5 px-3 text-right space-x-1">
                      <button
                        type="button"
                        onClick={() => openEdit(ep)}
                        className="p-1.5 rounded border border-[#242424] text-[#9ca3af] hover:text-white"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteItem(ep.id)}
                        className="p-1.5 rounded border border-[#242424] text-[#9ca3af] hover:text-[#ef4444]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Create / Edit Episode Modal + AI Script Brief */}
        {formOpen && (
          <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
            <form
              onSubmit={handleSubmit}
              className="w-full max-w-2xl rounded-md border border-[#242424] bg-[#111111] p-5 space-y-3.5 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between border-b border-[#242424] pb-3">
                <h2 className="font-display text-lg font-bold text-white">
                  {editingId ? "Edit Episode Dossier" : "Create Episode"}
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
                    Source Story Lead (Optional)
                  </label>
                  <select
                    value={storyId}
                    onChange={(e) => setStoryId(e.target.value)}
                    className="w-full h-9 rounded border border-[#242424] bg-[#0a0a0a] px-2 text-xs text-white font-mono-tech"
                  >
                    <option value="">None</option>
                    {stories.map((st) => (
                      <option key={st.id} value={st.id}>
                        #{st.constituency_no} {st.title.slice(0, 42)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-mono-tech text-[10px] uppercase text-[#8a8a8a]">
                  Episode Title
                </label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., EP-05: Inside Sheopur's Kuno Corridor"
                  className="w-full h-9 rounded border border-[#242424] bg-[#0a0a0a] px-3 text-xs text-white focus:outline-none focus:border-[#ff8800]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="space-y-1">
                  <label className="font-mono-tech text-[10px] uppercase text-[#8a8a8a]">
                    Stage
                  </label>
                  <select
                    value={stage}
                    onChange={(e) => setStage(e.target.value as EpisodeStage)}
                    className="w-full h-9 rounded border border-[#242424] bg-[#0a0a0a] px-2 text-xs text-white font-mono-tech"
                  >
                    {STAGES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-mono-tech text-[10px] uppercase text-[#8a8a8a]">
                    Unit / Assignee
                  </label>
                  <input
                    value={assignee}
                    onChange={(e) => setAssignee(e.target.value)}
                    className="w-full h-9 rounded border border-[#242424] bg-[#0a0a0a] px-3 text-xs text-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-mono-tech text-[10px] uppercase text-[#8a8a8a]">
                    Target Publish Date
                  </label>
                  <input
                    type="date"
                    value={targetDate}
                    onChange={(e) => setTargetDate(e.target.value)}
                    className="w-full h-9 rounded border border-[#242424] bg-[#0a0a0a] px-2 text-xs text-white font-mono-tech"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="font-mono-tech text-[10px] uppercase text-[#8a8a8a]">
                    Script Notes &amp; Production Outline
                  </label>
                  <button
                    type="button"
                    disabled={aiBusy}
                    onClick={handleGenerateBrief}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-[#ff8800]/50 bg-[#ff8800]/10 font-mono-tech text-[11px] text-[#ff8800] hover:bg-[#ff8800] hover:text-black transition-colors disabled:opacity-50"
                  >
                    <Sparkles className="h-3 w-3" />
                    {aiBusy
                      ? "Generating..."
                      : "Generate Script Brief (AI / Data)"}
                  </button>
                </div>
                <textarea
                  rows={8}
                  value={scriptNotes}
                  onChange={(e) => setScriptNotes(e.target.value)}
                  placeholder="Write script beats or click 'Generate Script Brief' to pull constituency numbers, issues, and interview checklist..."
                  className="w-full rounded border border-[#242424] bg-[#0a0a0a] p-3 font-mono-tech text-[11px] text-white leading-relaxed focus:outline-none focus:border-[#ff8800]"
                />
                {aiProvider && (
                  <div className="font-mono-tech text-[10px] text-[#22c55e]">
                    {aiProvider === "openai"
                      ? "Generated via OpenAI API (gpt-4o-mini)."
                      : "Generated from verified constituency LGD & 2023 election dataset (add OPENAI_API_KEY in .env.local for LLM synthesis)."}
                  </div>
                )}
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
                  {editingId ? "Save Episode" : "Create Episode"}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </AppShell>
  );
}
