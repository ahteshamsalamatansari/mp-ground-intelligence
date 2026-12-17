"use client";

import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Clapperboard,
  FileText,
  Kanban,
  List,
  MapPin,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  UserRound,
} from "lucide-react";
import { ConstituencySelect } from "@/components/ops/ConstituencySelect";
import { useCreateIntent } from "@/components/shell/useCreateIntent";
import {
  Badge,
  ConfirmDialog,
  EmptyState,
  ErrorBanner,
  Field,
  Modal,
  PageHeader,
  STAGE_TONE,
  SearchInput,
  Segmented,
  SourceModeBadge,
} from "@/components/ui/primitives";
import { useOpsCollection } from "@/lib/hooks/useOpsCollection";
import type { DashboardSnapshot, Episode, EpisodeStage, GroundIssue, StoryLead } from "@/types/mp-intel";

interface EpisodePipelineViewProps {
  snapshot: DashboardSnapshot;
  autoCreate?: boolean;
}

/** Workflow stages as stored in the data model (see supabase/migrations). */
const STAGES: EpisodeStage[] = ["Research", "Script", "Shoot", "Edit", "Published"];

const STAGE_HINT: Record<EpisodeStage, string> = {
  Research: "Gathering facts & sources",
  Script: "Writing & outlining",
  Shoot: "Ready to shoot / in the field",
  Edit: "Editing & review",
  Published: "Live",
};

function formatDate(iso?: string | null) {
  if (!iso) return "No date";
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return iso;
  return new Date(y, m - 1, d).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

export function EpisodePipelineView({ snapshot, autoCreate = false }: EpisodePipelineViewProps) {
  const { items: episodes, busy, error, createItem, updateItem, deleteItem } = useOpsCollection<Episode>(
    "episodes",
    snapshot.episodes,
    snapshot.sourceMode,
    snapshot.constituencies
  );
  const { items: stories } = useOpsCollection<StoryLead>("stories", snapshot.stories, snapshot.sourceMode, snapshot.constituencies);
  const { items: issues } = useOpsCollection<GroundIssue>("issues", snapshot.issues, snapshot.sourceMode, snapshot.constituencies);

  const [query, setQuery] = useState("");
  const [assigneeFilter, setAssigneeFilter] = useState("ALL");
  const [viewMode, setViewMode] = useState<"kanban" | "list">("kanban");
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<EpisodeStage | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Episode | null>(null);

  const [formOpen, setFormOpen] = useState(autoCreate);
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
    episodes.forEach((ep) => ep.assignee && set.add(ep.assignee));
    return Array.from(set).sort();
  }, [episodes]);

  const storyById = useMemo(() => new Map(stories.map((s) => [s.id, s])), [stories]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return episodes.filter((ep) => {
      if (assigneeFilter !== "ALL" && ep.assignee !== assigneeFilter) return false;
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
    const map: Record<EpisodeStage, Episode[]> = { Research: [], Script: [], Shoot: [], Edit: [], Published: [] };
    for (const ep of filtered) map[ep.stage]?.push(ep);
    return map;
  }, [filtered]);

  const openCreate = (defaultStage: EpisodeStage = "Research") => {
    setEditingId(null);
    setConstituencyNo(1);
    setStoryId("");
    setTitle("");
    setStage(defaultStage);
    setAssignee("Editorial Desk");
    setTargetDate(new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10));
    setScriptNotes("");
    setAiProvider(null);
    setFormOpen(true);
  };
  useCreateIntent("episodes", () => openCreate(), autoCreate);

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
    const ok = editingId ? await updateItem(editingId, payload) : Boolean(await createItem(payload));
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
      const seatIssues = issues.filter((i) => i.constituency_no === constituencyNo).map((i) => `${i.category}: ${i.title}`);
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
      const data = (await res.json()) as { outline?: string; provider?: string };
      if (data.outline) {
        setScriptNotes(data.outline);
        setAiProvider(data.provider ?? null);
      }
    } finally {
      setAiBusy(false);
    }
  };

  const confirmDelete = async () => {
    if (deleteTarget && (await deleteItem(deleteTarget.id))) setDeleteTarget(null);
  };

  const EpisodeCard = ({ ep }: { ep: Episode }) => {
    const idx = STAGES.indexOf(ep.stage);
    const story = ep.story_id ? storyById.get(ep.story_id) : undefined;
    return (
      <div
        draggable
        onDragStart={(e) => {
          setDraggedId(ep.id);
          e.dataTransfer.setData("text/plain", ep.id);
          e.dataTransfer.effectAllowed = "move";
        }}
        onDragEnd={() => {
          setDraggedId(null);
          setDragOverStage(null);
        }}
        className={`card group cursor-grab p-3 transition-shadow hover:shadow-pop active:cursor-grabbing ${draggedId === ep.id ? "opacity-40" : ""}`}
      >
        <div className="flex items-start justify-between gap-2">
          <button type="button" onClick={() => openEdit(ep)} className="text-left text-[13px] font-semibold leading-snug text-fg hover:text-accent-ink">
            {ep.title}
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(ep)}
            className="btn btn-ghost btn-danger btn-icon btn-sm shrink-0 opacity-0 transition-opacity focus:opacity-100 group-hover:opacity-100"
            aria-label={`Delete ${ep.title}`}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="mt-2 space-y-1 text-[12px] text-fg-muted">
          <Link href={`/constituencies/${ep.constituency_no}`} className="flex items-center gap-1.5 hover:text-fg">
            <MapPin className="h-3 w-3" /> AC {ep.constituency_no} · {ep.constituency_name}
          </Link>
          {story && (
            <div className="flex items-center gap-1.5 truncate" title={story.title}>
              <Sparkles className="h-3 w-3 shrink-0" /> <span className="truncate">{story.title}</span>
            </div>
          )}
          {ep.script_notes && (
            <div className="flex items-center gap-1.5">
              <FileText className="h-3 w-3" /> Script notes
            </div>
          )}
        </div>
        <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-line pt-2 text-[11.5px] text-fg-muted">
          <span className="inline-flex min-w-0 items-center gap-1 truncate">
            <UserRound className="h-3 w-3 shrink-0" /> {ep.assignee}
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 tabular">
            <CalendarDays className="h-3 w-3" /> {formatDate(ep.target_publish_date)}
          </span>
        </div>
        <div className="mt-2 flex items-center justify-between">
          <button
            type="button"
            disabled={idx <= 0 || busy}
            onClick={() => moveStage(ep, STAGES[idx - 1])}
            className="btn btn-ghost btn-sm px-1.5 disabled:invisible"
            aria-label={`Move ${ep.title} back to ${STAGES[idx - 1] ?? ""}`}
          >
            <ArrowLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={idx >= STAGES.length - 1 || busy}
            onClick={() => moveStage(ep, STAGES[idx + 1])}
            className="btn btn-ghost btn-sm px-1.5 text-[11.5px] disabled:invisible"
            aria-label={`Move ${ep.title} to ${STAGES[idx + 1] ?? ""}`}
          >
            {STAGES[idx + 1]} <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Production"
        title="Episode Pipeline"
        description="Every episode from research to publication. Drag cards between stages, or use the arrows for keyboard-friendly moves."
        meta={<SourceModeBadge mode={snapshot.sourceMode} />}
        actions={
          <>
            <Segmented
              label="View"
              value={viewMode}
              onChange={setViewMode}
              options={[
                { value: "kanban", label: "Board", icon: Kanban },
                { value: "list", label: "List", icon: List },
              ]}
            />
            <button type="button" onClick={() => openCreate()} className="btn btn-primary">
              <Plus className="h-4 w-4" /> New episode
            </button>
          </>
        }
      />

      {/* Stage progress summary */}
      <div className="card flex overflow-x-auto">
        {STAGES.map((st, i) => (
          <div key={st} className={`min-w-[96px] flex-1 px-3 py-2.5 ${i > 0 ? "border-l border-line" : ""}`}>
            <div className="flex items-center gap-1.5 text-[11.5px] font-medium text-fg-muted">
              <span className={`h-1.5 w-1.5 rounded-full ${st === "Published" ? "bg-success" : st === "Edit" ? "bg-accent" : st === "Shoot" ? "bg-warning" : st === "Script" ? "bg-info" : "bg-fg-subtle"}`} />
              <span className="truncate">{st}</span>
            </div>
            <div className="mt-0.5 text-[20px] font-bold text-fg tabular">{episodes.filter((e) => e.stage === st).length}</div>
          </div>
        ))}
      </div>

      <div className="card flex flex-wrap items-center gap-2 p-2.5">
        <SearchInput value={query} onChange={setQuery} placeholder="Search title, seat, assignee or script notes…" className="min-w-[220px] flex-1" />
        <select aria-label="Assignee" value={assigneeFilter} onChange={(e) => setAssigneeFilter(e.target.value)} className="field w-auto">
          <option value="ALL">All assignees</option>
          {assignees.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>
      </div>

      <ErrorBanner message={error} />

      {viewMode === "kanban" ? (
        <LayoutGroup>
          <div className="-mx-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
            <div className="grid min-w-[1100px] grid-cols-5 gap-3">
              {STAGES.map((st) => (
                <div
                  key={st}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = "move";
                    setDragOverStage(st);
                  }}
                  onDragLeave={() => setDragOverStage((d) => (d === st ? null : d))}
                  onDrop={async (e) => {
                    e.preventDefault();
                    const id = e.dataTransfer.getData("text/plain") || draggedId;
                    const ep = episodes.find((x) => x.id === id);
                    setDragOverStage(null);
                    setDraggedId(null);
                    if (ep) await moveStage(ep, st);
                  }}
                  className={`flex min-h-[420px] flex-col rounded-xl border p-2 transition-colors ${
                    dragOverStage === st ? "border-accent bg-accent/6" : "border-line bg-surface-2/60"
                  }`}
                >
                  <div className="flex items-start justify-between px-1.5 pb-2 pt-1">
                    <div>
                      <Badge tone={STAGE_TONE[st]} dot>
                        {st}
                      </Badge>
                      <div className="mt-1 text-[11px] text-fg-subtle">{STAGE_HINT[st]}</div>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="text-[12px] text-fg-muted tabular">{byStage[st].length}</span>
                      <button type="button" onClick={() => openCreate(st)} className="btn btn-ghost btn-icon btn-sm" aria-label={`Add episode to ${st}`}>
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-1 flex-col gap-2">
                    <AnimatePresence initial={false}>
                      {byStage[st].map((ep) => (
                        <motion.div
                          key={ep.id}
                          layout
                          layoutId={`ep-${ep.id}`}
                          initial={{ opacity: 0, scale: 0.98 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.98 }}
                          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                        >
                          <EpisodeCard ep={ep} />
                        </motion.div>
                      ))}
                    </AnimatePresence>
                    {byStage[st].length === 0 && (
                      <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-line-strong p-4 text-center text-[12px] text-fg-subtle">
                        Drop an episode here
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </LayoutGroup>
      ) : filtered.length === 0 ? (
        <EmptyState icon={Clapperboard} title="No episodes match" description="Create an episode or promote a story lead from the Story Finder." />
      ) : (
        <div className="card overflow-x-auto">
          <table className="data-table min-w-[820px]">
            <thead>
              <tr>
                <th>Episode</th>
                <th>Constituency</th>
                <th>Assigned</th>
                <th>Target date</th>
                <th>Stage</th>
                <th className="w-20" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((ep) => (
                <tr key={ep.id}>
                  <td className="max-w-[340px]">
                    <button type="button" onClick={() => openEdit(ep)} className="text-left font-semibold text-fg hover:text-accent-ink">
                      {ep.title}
                    </button>
                    {ep.story_id && storyById.get(ep.story_id) && (
                      <div className="truncate text-[12px] text-fg-muted">Story: {storyById.get(ep.story_id)?.title}</div>
                    )}
                  </td>
                  <td>
                    <Link href={`/constituencies/${ep.constituency_no}`} className="text-fg hover:text-accent-ink">
                      <span className="text-fg-subtle tabular">#{ep.constituency_no}</span> {ep.constituency_name}
                    </Link>
                  </td>
                  <td className="text-fg-muted">{ep.assignee}</td>
                  <td className="text-fg-muted tabular">{formatDate(ep.target_publish_date)}</td>
                  <td>
                    <select
                      aria-label={`Stage for ${ep.title}`}
                      value={ep.stage}
                      onChange={(e) => moveStage(ep, e.target.value as EpisodeStage)}
                      className="field h-7 w-auto pr-7 text-[12px]"
                    >
                      {STAGES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <div className="flex items-center gap-0.5">
                      <button type="button" onClick={() => openEdit(ep)} className="btn btn-ghost btn-icon btn-sm" aria-label={`Edit ${ep.title}`}>
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button type="button" onClick={() => setDeleteTarget(ep)} className="btn btn-ghost btn-danger btn-icon btn-sm" aria-label={`Delete ${ep.title}`}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSubmit={handleSubmit}
        size="lg"
        title={editingId ? "Edit episode" : "Create an episode"}
        description="Production details, linked research and the working script."
        footer={
          <>
            {editingId && (
              <button
                type="button"
                className="btn btn-ghost btn-danger mr-auto"
                onClick={() => {
                  const ep = episodes.find((x) => x.id === editingId);
                  if (ep) {
                    setFormOpen(false);
                    setDeleteTarget(ep);
                  }
                }}
              >
                <Trash2 className="h-4 w-4" /> Delete
              </button>
            )}
            <button type="button" onClick={() => setFormOpen(false)} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={busy || !title.trim()} className="btn btn-primary">
              {editingId ? "Save changes" : "Create episode"}
            </button>
          </>
        }
      >
        <Field label="Episode title">
          <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. EP-04: Water in Mandla's tribal belt" className="field" />
        </Field>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Constituency">
            <ConstituencySelect constituencies={snapshot.constituencies} value={constituencyNo} onChange={setConstituencyNo} />
          </Field>
          <Field label="Linked story lead">
            <select value={storyId} onChange={(e) => setStoryId(e.target.value)} className="field">
              <option value="">None</option>
              {stories.map((s) => (
                <option key={s.id} value={s.id}>
                  #{s.constituency_no} · {s.title}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Field label="Stage">
            <select value={stage} onChange={(e) => setStage(e.target.value as EpisodeStage)} className="field">
              {STAGES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Assigned to">
            <input value={assignee} onChange={(e) => setAssignee(e.target.value)} list="assignee-options" className="field" />
            <datalist id="assignee-options">
              {assignees.map((a) => (
                <option key={a} value={a} />
              ))}
            </datalist>
          </Field>
          <Field label="Target publish date">
            <input type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} className="field" />
          </Field>
        </div>
        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="label mb-0">Script notes & production outline</span>
            <button type="button" disabled={aiBusy} onClick={handleGenerateBrief} className="btn btn-secondary btn-sm">
              <Sparkles className="h-3.5 w-3.5" />
              {aiBusy ? "Generating…" : "Generate script brief"}
            </button>
          </div>
          <textarea
            rows={9}
            value={scriptNotes}
            onChange={(e) => setScriptNotes(e.target.value)}
            aria-label="Script notes"
            placeholder="Write script beats, or generate a brief from the constituency's data, issues and linked story…"
            className="field font-mono text-[12px]"
          />
          {aiProvider && (
            <p className="mt-1 text-[11.5px] text-fg-muted">
              {aiProvider === "openai"
                ? "Drafted with the OpenAI API — review every claim before use."
                : "Built from the local constituency dataset (LGD + 2023 results). Add OPENAI_API_KEY for an AI-written draft."}
            </p>
          )}
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this episode?"
        description={deleteTarget ? `“${deleteTarget.title}” will be removed from the pipeline.` : ""}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        busy={busy}
      />
    </div>
  );
}
