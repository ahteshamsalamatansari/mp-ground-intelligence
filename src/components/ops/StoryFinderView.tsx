"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Archive,
  ArrowUpRight,
  CheckCircle2,
  Clapperboard,
  ExternalLink,
  MapPin,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  UserRound,
} from "lucide-react";
import { ConstituencySelect } from "@/components/ops/ConstituencySelect";
import { useCreateIntent } from "@/components/shell/useCreateIntent";
import { staggerContainer, staggerItem } from "@/components/ui/MotionPrimitives";
import {
  Badge,
  ConfirmDialog,
  EmptyState,
  ErrorBanner,
  Field,
  Modal,
  PageHeader,
  PRIORITY_TONE,
  SEVERITY_TONE,
  STORY_STATUS_TONE,
  SearchInput,
  SourceModeBadge,
} from "@/components/ui/primitives";
import { useOpsCollection } from "@/lib/hooks/useOpsCollection";
import type { DashboardSnapshot, Episode, EvidenceItem, GroundIssue, StoryLead, StoryStatus } from "@/types/mp-intel";

interface StoryFinderViewProps {
  snapshot: DashboardSnapshot;
  autoCreate?: boolean;
}

const STORY_STATUSES: StoryStatus[] = ["Lead", "Field Check", "Confirmed", "Greenlit"];
const PRIORITIES: StoryLead["priority"][] = ["Normal", "High", "Urgent"];

export function StoryFinderView({ snapshot, autoCreate = false }: StoryFinderViewProps) {
  const { items: stories, busy, error, createItem, updateItem, deleteItem } = useOpsCollection<StoryLead>(
    "stories",
    snapshot.stories,
    snapshot.sourceMode,
    snapshot.constituencies
  );
  const { items: episodes, createItem: createEpisode } = useOpsCollection<Episode>(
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
  const { items: issues } = useOpsCollection<GroundIssue>("issues", snapshot.issues, snapshot.sourceMode, snapshot.constituencies);

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [priorityFilter, setPriorityFilter] = useState("ALL");
  const [promotedNotice, setPromotedNotice] = useState<string | null>(null);
  const [workspaceId, setWorkspaceId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<StoryLead | null>(null);

  const [formOpen, setFormOpen] = useState(autoCreate);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [constituencyNo, setConstituencyNo] = useState<number>(2);
  const [title, setTitle] = useState("");
  const [angle, setAngle] = useState("");
  const [sourceContact, setSourceContact] = useState("");
  const [priority, setPriority] = useState<StoryLead["priority"]>("High");
  const [status, setStatus] = useState<StoryStatus>("Lead");

  const promotedStoryIds = useMemo(() => {
    const set = new Set<string>();
    for (const ep of episodes) if (ep.story_id) set.add(ep.story_id);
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
    for (const st of stories) counts[st.status] = (counts[st.status] || 0) + 1;
    return counts;
  }, [stories]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return stories.filter((st) => {
      if (statusFilter !== "ALL" && st.status !== statusFilter) return false;
      if (priorityFilter !== "ALL" && st.priority !== priorityFilter) return false;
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

  const workspace = workspaceId ? stories.find((s) => s.id === workspaceId) ?? null : null;
  const workspaceSeat = workspace ? snapshot.constituencies.find((c) => c.no === workspace.constituency_no) : undefined;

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
  useCreateIntent("stories", openCreate, autoCreate);

  const openEdit = (st: StoryLead) => {
    setWorkspaceId(null);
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
    const ok = editingId ? await updateItem(editingId, payload) : Boolean(await createItem(payload));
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
      target_publish_date: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
    });
    if (ep) {
      if (st.status !== "Greenlit") await updateItem(st.id, { status: "Greenlit" });
      setPromotedNotice(`“${st.title}” was added to the Episode Pipeline in the Research stage.`);
      setTimeout(() => setPromotedNotice(null), 5000);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    if (await deleteItem(deleteTarget.id)) {
      if (workspaceId === deleteTarget.id) setWorkspaceId(null);
      setDeleteTarget(null);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Research"
        title="Story Finder"
        description="The editorial research desk: local story leads, their angle and sources, verification progress, and the path into production."
        meta={<SourceModeBadge mode={snapshot.sourceMode} />}
        actions={
          <button type="button" onClick={openCreate} className="btn btn-primary">
            <Plus className="h-4 w-4" /> Add story lead
          </button>
        }
      />

      {/* Verification funnel */}
      <div className="card grid grid-cols-2 divide-line overflow-hidden sm:grid-cols-5 sm:divide-x">
        {[{ key: "ALL", label: "All leads", count: stories.length }, ...STORY_STATUSES.map((s) => ({ key: s, label: s, count: statusCounts[s] ?? 0 }))].map(
          (step) => {
            const active = statusFilter === step.key;
            return (
              <button
                key={step.key}
                type="button"
                aria-pressed={active}
                onClick={() => setStatusFilter(active && step.key !== "ALL" ? "ALL" : step.key)}
                className={`relative px-4 py-3 text-left transition-colors hover:bg-surface-hover ${active ? "bg-surface-2" : ""}`}
              >
                {active && <motion.span layoutId="story-funnel" className="absolute inset-x-0 bottom-0 h-[2px] bg-accent" />}
                <div className="text-[12px] font-medium text-fg-muted">{step.label}</div>
                <div className="mt-0.5 text-[22px] font-bold leading-tight text-fg tabular">{step.count}</div>
              </button>
            );
          }
        )}
      </div>

      <div className="card flex flex-wrap items-center gap-2 p-2.5">
        <SearchInput value={query} onChange={setQuery} placeholder="Search headline, angle, seat or source…" className="min-w-[220px] flex-1" />
        <select aria-label="Priority" value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)} className="field w-auto">
          <option value="ALL">All priorities</option>
          {PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </div>

      <AnimatePresence>
        {promotedNotice && (
          <motion.div
            role="status"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="flex items-center justify-between gap-3 rounded-lg border border-success/40 bg-success/8 px-3 py-2 text-[13px] text-success-ink"
          >
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" /> {promotedNotice}
            </span>
            <Link href="/pipeline" className="font-semibold underline">
              View pipeline
            </Link>
          </motion.div>
        )}
      </AnimatePresence>

      <ErrorBanner message={error} />

      {filtered.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title={stories.length === 0 ? "No story leads yet" : "No leads match these filters"}
          description="Story leads capture a local angle worth reporting, who told you about it and how far it has been verified."
          action={
            <button type="button" className="btn btn-primary" onClick={openCreate}>
              <Plus className="h-4 w-4" /> Add story lead
            </button>
          }
        />
      ) : (
        <motion.div variants={staggerContainer} initial="hidden" animate="show" className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((st) => {
            const linkedEv = evidenceByStory.get(st.id) ?? [];
            const promoted = promotedStoryIds.has(st.id);
            const stepIdx = STORY_STATUSES.indexOf(st.status);
            return (
              <motion.article key={st.id} variants={staggerItem} className="card group flex flex-col p-4 transition-shadow hover:shadow-pop">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Badge tone={PRIORITY_TONE[st.priority]} dot>
                      {st.priority}
                    </Badge>
                    <Badge tone={STORY_STATUS_TONE[st.status]}>{st.status}</Badge>
                  </div>
                  <div className="flex items-center gap-0.5 opacity-70 transition-opacity group-hover:opacity-100">
                    <button type="button" onClick={() => openEdit(st)} className="btn btn-ghost btn-icon btn-sm" aria-label={`Edit ${st.title}`}>
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button type="button" onClick={() => setDeleteTarget(st)} className="btn btn-ghost btn-danger btn-icon btn-sm" aria-label={`Delete ${st.title}`}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <button type="button" onClick={() => setWorkspaceId(st.id)} className="mt-3 text-left">
                  <h3 className="text-[15px] font-semibold leading-snug text-fg group-hover:text-accent-ink">{st.title}</h3>
                </button>
                {st.angle && <p className="mt-1.5 line-clamp-3 text-[13px] leading-relaxed text-fg-muted">{st.angle}</p>}

                <div className="mt-3 space-y-1 text-[12px] text-fg-muted">
                  <Link href={`/constituencies/${st.constituency_no}`} className="inline-flex items-center gap-1.5 hover:text-fg">
                    <MapPin className="h-3.5 w-3.5" /> AC {st.constituency_no} · {st.constituency_name}
                  </Link>
                  {st.source_contact && (
                    <div className="flex items-center gap-1.5">
                      <UserRound className="h-3.5 w-3.5" /> {st.source_contact}
                    </div>
                  )}
                </div>

                {/* Verification progress */}
                <div className="mt-4 flex items-center gap-1" aria-label={`Verification stage ${stepIdx + 1} of 4`}>
                  {STORY_STATUSES.map((s, i) => (
                    <span key={s} className={`h-1 flex-1 rounded-full ${i <= stepIdx ? "bg-accent" : "bg-surface-2"}`} />
                  ))}
                </div>

                <div className="mt-auto flex items-center justify-between gap-2 border-t border-line pt-3" style={{ marginTop: "1rem" }}>
                  <span className="inline-flex items-center gap-1 text-[12px] text-fg-muted tabular">
                    <Archive className="h-3.5 w-3.5" /> {linkedEv.length} evidence
                  </span>
                  {promoted ? (
                    <Badge tone="success">
                      <Clapperboard className="h-3 w-3" /> In pipeline
                    </Badge>
                  ) : (
                    <button type="button" disabled={busy} onClick={() => handlePromoteToEpisode(st)} className="btn btn-secondary btn-sm">
                      <Clapperboard className="h-3.5 w-3.5" /> Promote to episode
                    </button>
                  )}
                </div>
              </motion.article>
            );
          })}
        </motion.div>
      )}

      {/* Story workspace */}
      <Modal
        open={Boolean(workspace)}
        onClose={() => setWorkspaceId(null)}
        size="lg"
        eyebrow="Story workspace"
        title={workspace?.title ?? ""}
        footer={
          workspace && (
            <>
              <button type="button" className="btn btn-ghost btn-danger mr-auto" onClick={() => setDeleteTarget(workspace)}>
                <Trash2 className="h-4 w-4" /> Delete
              </button>
              <Link href={`/evidence?new=1`} className="btn btn-secondary">
                <Archive className="h-4 w-4" /> Add evidence
              </Link>
              <button type="button" className="btn btn-primary" onClick={() => openEdit(workspace)}>
                <Pencil className="h-4 w-4" /> Edit lead
              </button>
            </>
          )
        }
      >
        {workspace && (
          <>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge tone={PRIORITY_TONE[workspace.priority]} dot>
                {workspace.priority} priority
              </Badge>
              <select
                aria-label="Research status"
                value={workspace.status}
                onChange={(e) => updateItem(workspace.id, { status: e.target.value })}
                className="field h-7 w-auto pr-7 text-[12px]"
              >
                {STORY_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              {promotedStoryIds.has(workspace.id) && <Badge tone="success">In episode pipeline</Badge>}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <div className="label">Angle & hook</div>
                <p className="whitespace-pre-line text-[13.5px] leading-relaxed text-fg">{workspace.angle || "No angle written yet."}</p>
                <div className="label mt-4">Source / local contact</div>
                <p className="text-[13.5px] text-fg">{workspace.source_contact || "—"}</p>
              </div>
              {workspaceSeat && (
                <div className="well space-y-1.5 p-3 text-[12.5px]">
                  <div className="eyebrow">Location</div>
                  <Link href={`/constituencies/${workspaceSeat.no}`} className="flex items-center gap-1 font-semibold text-fg hover:text-accent-ink">
                    AC {workspaceSeat.no} {workspaceSeat.name} <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                  <div className="text-fg-muted">
                    {workspaceSeat.primary_district} · {workspaceSeat.division ?? "—"} division
                  </div>
                  <div className="text-fg-muted">
                    MLA: {workspaceSeat.current_mla} ({workspaceSeat.current_party})
                  </div>
                </div>
              )}
            </div>

            <div>
              <div className="label">Evidence & source references ({(evidenceByStory.get(workspace.id) ?? []).length})</div>
              <div className="space-y-1.5">
                {(evidenceByStory.get(workspace.id) ?? []).map((ev) => (
                  <div key={ev.id} className="well flex items-center justify-between gap-2 px-3 py-2 text-[13px]">
                    <span className="flex min-w-0 items-center gap-2">
                      <Badge>{ev.evidence_type}</Badge>
                      <span className="truncate text-fg">{ev.title}</span>
                    </span>
                    {ev.source_url && (
                      <a href={ev.source_url} target="_blank" rel="noopener noreferrer" className="inline-flex shrink-0 items-center gap-1 text-[12px] text-accent-ink hover:underline">
                        Source <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                ))}
                {(evidenceByStory.get(workspace.id) ?? []).length === 0 && (
                  <p className="text-[13px] text-fg-muted">No evidence is linked to this lead yet. Link items from the Evidence Vault.</p>
                )}
              </div>
            </div>

            <div>
              <div className="label">Related issues in this constituency</div>
              <div className="space-y-1.5">
                {issues
                  .filter((i) => i.constituency_no === workspace.constituency_no)
                  .map((i) => (
                    <div key={i.id} className="well flex items-center justify-between gap-2 px-3 py-2 text-[13px]">
                      <span className="flex min-w-0 items-center gap-2">
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-fg-subtle" />
                        <span className="truncate text-fg">{i.title}</span>
                      </span>
                      <Badge tone={SEVERITY_TONE[i.severity]}>{i.severity}</Badge>
                    </div>
                  ))}
                {issues.filter((i) => i.constituency_no === workspace.constituency_no).length === 0 && (
                  <p className="text-[13px] text-fg-muted">No issues logged for this constituency.</p>
                )}
              </div>
            </div>
          </>
        )}
      </Modal>

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSubmit={handleSubmit}
        title={editingId ? "Edit story lead" : "Add a story lead"}
        description="Capture the angle while it is fresh; verification comes next."
        footer={
          <>
            <button type="button" onClick={() => setFormOpen(false)} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={busy || !title.trim()} className="btn btn-primary">
              {editingId ? "Save changes" : "Save story lead"}
            </button>
          </>
        }
      >
        <Field label="Constituency">
          <ConstituencySelect constituencies={snapshot.constituencies} value={constituencyNo} onChange={setConstituencyNo} />
        </Field>
        <Field label="Headline / working title">
          <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Why Sailana youth mobilised behind BAP" className="field" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Priority">
            <select value={priority} onChange={(e) => setPriority(e.target.value as StoryLead["priority"])} className="field">
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Research status">
            <select value={status} onChange={(e) => setStatus(e.target.value as StoryStatus)} className="field">
              {STORY_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <Field label="Source / local contact">
          <input value={sourceContact} onChange={(e) => setSourceContact(e.target.value)} placeholder="Stringer, community leader or RTI contact" className="field" />
        </Field>
        <Field label="Editorial angle & hook">
          <textarea rows={4} value={angle} onChange={(e) => setAngle(e.target.value)} placeholder="What makes this local story compelling on camera?" className="field" />
        </Field>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this story lead?"
        description={deleteTarget ? `“${deleteTarget.title}” will be removed. Episodes and evidence that reference it are kept.` : ""}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        busy={busy}
      />
    </div>
  );
}
