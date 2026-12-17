"use client";

import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Archive,
  ExternalLink,
  KanbanSquare,
  LayoutList,
  MapPin,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { ConstituencySelect } from "@/components/ops/ConstituencySelect";
import { useCreateIntent } from "@/components/shell/useCreateIntent";
import {
  Badge,
  ConfirmDialog,
  EmptyState,
  ErrorBanner,
  Field,
  ISSUE_STATUS_TONE,
  Modal,
  PageHeader,
  SEVERITY_TONE,
  SearchInput,
  Segmented,
  SourceModeBadge,
} from "@/components/ui/primitives";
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
  autoCreate?: boolean;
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
const STATUSES: IssueStatus[] = ["Open", "Investigating", "Verified", "Resolved"];
const SEVERITY_RANK: Record<IssueSeverity, number> = { Critical: 0, High: 1, Medium: 2, Low: 3 };

function formatDate(iso: string) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export function IssueTrackerView({ snapshot, autoCreate = false }: IssueTrackerViewProps) {
  const { items: issues, busy, error, createItem, updateItem, deleteItem } =
    useOpsCollection<GroundIssue>("issues", snapshot.issues, snapshot.sourceMode, snapshot.constituencies);

  const { items: evidenceList, createItem: createEvidence } = useOpsCollection<EvidenceItem>(
    "evidence",
    snapshot.evidence,
    snapshot.sourceMode,
    snapshot.constituencies
  );

  const [query, setQuery] = useState("");
  const [catFilter, setCatFilter] = useState<string>("ALL");
  const [sevFilter, setSevFilter] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [view, setView] = useState<"list" | "board">("list");
  const [dragId, setDragId] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<IssueStatus | null>(null);

  const [formOpen, setFormOpen] = useState(autoCreate);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [constituencyNo, setConstituencyNo] = useState<number>(1);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<IssueCategory>("Roads");
  const [severity, setSeverity] = useState<IssueSeverity>("High");
  const [status, setStatus] = useState<IssueStatus>("Open");
  const [locationLabel, setLocationLabel] = useState("");
  const [summary, setSummary] = useState("");

  const [detailId, setDetailId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<GroundIssue | null>(null);

  // Quick evidence attach dialog for an issue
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
    for (const iss of issues) counts[iss.category] = (counts[iss.category] || 0) + 1;
    return counts;
  }, [issues]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return issues
      .filter((iss) => {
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
      })
      .sort((a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity]);
  }, [issues, query, catFilter, sevFilter, statusFilter]);

  const detail = detailId ? issues.find((i) => i.id === detailId) ?? null : null;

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
  useCreateIntent("issues", openCreate, autoCreate);

  const openEdit = (iss: GroundIssue) => {
    setDetailId(null);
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
    const ok = editingId ? await updateItem(editingId, payload) : Boolean(await createItem(payload));
    if (ok) setFormOpen(false);
  };

  const openAttach = (iss: GroundIssue) => {
    setDetailId(null);
    setAttachIssue(iss);
    setEvTitle("");
    setEvType("Document");
    setEvUrl("");
    setEvNotes("");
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
    if (created) setAttachIssue(null);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const ok = await deleteItem(deleteTarget.id);
    if (ok) {
      if (detailId === deleteTarget.id) setDetailId(null);
      setDeleteTarget(null);
    }
  };

  const filtersActive = catFilter !== "ALL" || sevFilter !== "ALL" || statusFilter !== "ALL" || query;

  const IssueActions = ({ iss }: { iss: GroundIssue }) => (
    <div className="flex items-center gap-0.5">
      <button type="button" onClick={() => openEdit(iss)} className="btn btn-ghost btn-icon btn-sm" aria-label={`Edit ${iss.title}`}>
        <Pencil className="h-3.5 w-3.5" />
      </button>
      <button type="button" onClick={() => setDeleteTarget(iss)} className="btn btn-ghost btn-danger btn-icon btn-sm" aria-label={`Delete ${iss.title}`}>
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Research"
        title="Issues Tracker"
        description="Civic and governance problems logged from the ground, with severity, verification status and linked evidence."
        meta={<SourceModeBadge mode={snapshot.sourceMode} />}
        actions={
          <>
            <Segmented
              label="View"
              value={view}
              onChange={setView}
              options={[
                { value: "list", label: "List", icon: LayoutList },
                { value: "board", label: "Board", icon: KanbanSquare },
              ]}
            />
            <button type="button" onClick={openCreate} className="btn btn-primary">
              <Plus className="h-4 w-4" /> Log issue
            </button>
          </>
        }
      />

      {/* Category chips */}
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by category">
        <button type="button" className="chip" aria-pressed={catFilter === "ALL"} onClick={() => setCatFilter("ALL")}>
          All <span className="chip-count">{issues.length}</span>
        </button>
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            className="chip"
            aria-pressed={catFilter === cat}
            onClick={() => setCatFilter(catFilter === cat ? "ALL" : cat)}
          >
            {cat} <span className="chip-count">{categoryCounts[cat] ?? 0}</span>
          </button>
        ))}
      </div>

      {/* Filter bar */}
      <div className="card flex flex-wrap items-center gap-2 p-2.5">
        <SearchInput
          value={query}
          onChange={setQuery}
          placeholder="Search title, seat #, district or location…"
          className="min-w-[220px] flex-1"
        />
        <select aria-label="Severity" value={sevFilter} onChange={(e) => setSevFilter(e.target.value)} className="field w-auto">
          <option value="ALL">All severities</option>
          {SEVERITIES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        {view === "list" && (
          <select aria-label="Status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="field w-auto">
            <option value="ALL">All statuses</option>
            {STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        )}
        <span className="ml-auto px-1 text-[12px] text-fg-muted tabular">
          {filtered.length} of {issues.length}
        </span>
      </div>

      <ErrorBanner message={error} />

      {filtered.length === 0 ? (
        <EmptyState
          icon={AlertTriangle}
          title={issues.length === 0 ? "No issues logged yet" : "No issues match these filters"}
          description={issues.length === 0 ? "Log the first ground issue to start tracking it." : "Try clearing a filter or search term."}
          action={
            filtersActive ? (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setQuery("");
                  setCatFilter("ALL");
                  setSevFilter("ALL");
                  setStatusFilter("ALL");
                }}
              >
                Clear filters
              </button>
            ) : (
              <button type="button" className="btn btn-primary" onClick={openCreate}>
                <Plus className="h-4 w-4" /> Log issue
              </button>
            )
          }
        />
      ) : view === "list" ? (
        <div className="card overflow-x-auto">
          <table className="data-table min-w-[860px]">
            <thead>
              <tr>
                <th>Issue</th>
                <th>Location</th>
                <th>Category</th>
                <th>Severity</th>
                <th>Status</th>
                <th className="text-right">Evidence</th>
                <th className="w-20" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((iss) => {
                const linked = evidenceByIssue.get(iss.id) ?? [];
                return (
                  <tr key={iss.id}>
                    <td className="max-w-[360px]">
                      <button
                        type="button"
                        onClick={() => setDetailId(iss.id)}
                        className="block text-left text-[13.5px] font-semibold text-fg hover:text-accent-ink"
                      >
                        {iss.title}
                      </button>
                      {iss.summary && <p className="mt-0.5 line-clamp-1 text-[12px] text-fg-muted">{iss.summary}</p>}
                    </td>
                    <td>
                      <Link href={`/constituencies/${iss.constituency_no}`} className="text-[13px] font-medium text-fg hover:text-accent-ink">
                        <span className="text-fg-subtle tabular">#{iss.constituency_no}</span> {iss.constituency_name}
                      </Link>
                      <div className="text-[12px] text-fg-muted">
                        {[iss.location_label, iss.district].filter(Boolean).join(" · ")}
                      </div>
                    </td>
                    <td>
                      <Badge>{iss.category}</Badge>
                    </td>
                    <td>
                      <Badge tone={SEVERITY_TONE[iss.severity]} dot>
                        {iss.severity}
                      </Badge>
                    </td>
                    <td>
                      <select
                        aria-label={`Status for ${iss.title}`}
                        value={iss.status}
                        onChange={(e) => updateItem(iss.id, { status: e.target.value })}
                        className="field h-7 w-auto pr-7 text-[12px]"
                      >
                        {STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="text-right">
                      <button
                        type="button"
                        onClick={() => openAttach(iss)}
                        className="inline-flex items-center gap-1 text-[12px] text-fg-muted hover:text-accent-ink"
                        title="Attach evidence"
                      >
                        <Archive className="h-3.5 w-3.5" />
                        <span className="tabular">{linked.length}</span>
                        <Plus className="h-3 w-3" />
                      </button>
                    </td>
                    <td>
                      <IssueActions iss={iss} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <LayoutGroup>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
            {STATUSES.map((col) => {
              const colItems = filtered.filter((i) => i.status === col);
              return (
                <div
                  key={col}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOver(col);
                  }}
                  onDragLeave={() => setDragOver((d) => (d === col ? null : d))}
                  onDrop={(e) => {
                    e.preventDefault();
                    const id = e.dataTransfer.getData("text/plain") || dragId;
                    const target = issues.find((i) => i.id === id);
                    if (target && target.status !== col) updateItem(target.id, { status: col });
                    setDragId(null);
                    setDragOver(null);
                  }}
                  className={`flex min-h-[220px] flex-col rounded-xl border bg-surface-2/60 p-2 transition-colors ${
                    dragOver === col ? "border-accent bg-accent/6" : "border-line"
                  }`}
                >
                  <div className="flex items-center justify-between px-1.5 pb-2 pt-1">
                    <Badge tone={ISSUE_STATUS_TONE[col]} dot>
                      {col}
                    </Badge>
                    <span className="text-[12px] text-fg-muted tabular">{colItems.length}</span>
                  </div>
                  <div className="flex flex-1 flex-col gap-2">
                    <AnimatePresence initial={false}>
                      {colItems.map((iss) => (
                        <motion.div
                          layout
                          layoutId={`issue-${iss.id}`}
                          key={iss.id}
                          initial={{ opacity: 0, scale: 0.98 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.98 }}
                          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                        >
                          <div
                            draggable
                            onDragStart={(e) => {
                              setDragId(iss.id);
                              e.dataTransfer.setData("text/plain", iss.id);
                            }}
                            onDragEnd={() => {
                              setDragId(null);
                              setDragOver(null);
                            }}
                            className={`card cursor-grab p-3 active:cursor-grabbing ${dragId === iss.id ? "opacity-50" : ""}`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <Badge tone={SEVERITY_TONE[iss.severity]} dot>
                                {iss.severity}
                              </Badge>
                              <span className="text-[11.5px] text-fg-subtle">{iss.category}</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => setDetailId(iss.id)}
                              className="mt-2 block text-left text-[13px] font-semibold leading-snug text-fg hover:text-accent-ink"
                            >
                              {iss.title}
                            </button>
                            <div className="mt-2 flex items-center justify-between text-[12px] text-fg-muted">
                              <span className="inline-flex min-w-0 items-center gap-1 truncate">
                                <MapPin className="h-3 w-3 shrink-0" /> {iss.constituency_name}
                              </span>
                              <span className="inline-flex items-center gap-1 tabular">
                                <Archive className="h-3 w-3" /> {(evidenceByIssue.get(iss.id) ?? []).length}
                              </span>
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                    {colItems.length === 0 && (
                      <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-line-strong p-4 text-center text-[12px] text-fg-subtle">
                        Drop issues here
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </LayoutGroup>
      )}

      {/* Issue detail */}
      <Modal
        open={Boolean(detail)}
        onClose={() => setDetailId(null)}
        size="lg"
        eyebrow={detail ? `AC ${detail.constituency_no} · ${detail.constituency_name}` : undefined}
        title={detail?.title ?? ""}
        footer={
          detail && (
            <>
              <button type="button" className="btn btn-ghost btn-danger mr-auto" onClick={() => setDeleteTarget(detail)}>
                <Trash2 className="h-4 w-4" /> Delete
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => openAttach(detail)}>
                <Archive className="h-4 w-4" /> Attach evidence
              </button>
              <button type="button" className="btn btn-primary" onClick={() => openEdit(detail)}>
                <Pencil className="h-4 w-4" /> Edit
              </button>
            </>
          )
        }
      >
        {detail && (
          <>
            <div className="flex flex-wrap gap-1.5">
              <Badge tone={SEVERITY_TONE[detail.severity]} dot>
                {detail.severity}
              </Badge>
              <Badge tone={ISSUE_STATUS_TONE[detail.status]}>{detail.status}</Badge>
              <Badge>{detail.category}</Badge>
            </div>
            <dl className="grid grid-cols-2 gap-3 text-[13px]">
              <div>
                <dt className="label">Location</dt>
                <dd className="text-fg">{detail.location_label || "—"}</dd>
              </div>
              <div>
                <dt className="label">District</dt>
                <dd className="text-fg">{detail.district || "—"}</dd>
              </div>
              <div>
                <dt className="label">Constituency</dt>
                <dd>
                  <Link href={`/constituencies/${detail.constituency_no}`} className="font-medium text-accent-ink hover:underline">
                    AC {detail.constituency_no} {detail.constituency_name}
                  </Link>
                </dd>
              </div>
              <div>
                <dt className="label">Logged</dt>
                <dd className="text-fg">{formatDate(detail.created_at)}</dd>
              </div>
            </dl>
            <div>
              <div className="label">Research notes</div>
              <p className="whitespace-pre-line text-[13.5px] leading-relaxed text-fg">{detail.summary || "No notes recorded."}</p>
            </div>
            <div>
              <div className="label">Evidence & sources ({(evidenceByIssue.get(detail.id) ?? []).length})</div>
              <div className="space-y-1.5">
                {(evidenceByIssue.get(detail.id) ?? []).map((ev) => (
                  <div key={ev.id} className="well flex items-center justify-between gap-2 px-3 py-2 text-[13px]">
                    <span className="flex min-w-0 items-center gap-2">
                      <Badge>{ev.evidence_type}</Badge>
                      <span className="truncate text-fg">{ev.title}</span>
                    </span>
                    {ev.source_url ? (
                      <a href={ev.source_url} target="_blank" rel="noopener noreferrer" className="inline-flex shrink-0 items-center gap-1 text-[12px] text-accent-ink hover:underline">
                        Source <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : (
                      <span className="shrink-0 text-[12px] text-fg-subtle">No link</span>
                    )}
                  </div>
                ))}
                {(evidenceByIssue.get(detail.id) ?? []).length === 0 && (
                  <p className="text-[13px] text-fg-muted">No evidence attached yet.</p>
                )}
              </div>
            </div>
          </>
        )}
      </Modal>

      {/* Create / Edit Issue */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSubmit={handleSubmit}
        title={editingId ? "Edit issue" : "Log a ground issue"}
        description="Record what is happening, where, and how severe it is."
        footer={
          <>
            <button type="button" onClick={() => setFormOpen(false)} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={busy || !title.trim()} className="btn btn-primary">
              {editingId ? "Save changes" : "Create issue"}
            </button>
          </>
        }
      >
        <Field label="Constituency">
          <ConstituencySelect constituencies={snapshot.constituencies} value={constituencyNo} onChange={setConstituencyNo} />
        </Field>
        <Field label="Issue title">
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Drinking water pipeline leak across 6 wards"
            className="field"
          />
        </Field>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Field label="Category">
            <select value={category} onChange={(e) => setCategory(e.target.value as IssueCategory)} className="field">
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Severity">
            <select value={severity} onChange={(e) => setSeverity(e.target.value as IssueSeverity)} className="field">
              {SEVERITIES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Status">
            <select value={status} onChange={(e) => setStatus(e.target.value as IssueStatus)} className="field">
              {STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <Field label="Location / block / gram panchayat">
          <input value={locationLabel} onChange={(e) => setLocationLabel(e.target.value)} placeholder="e.g. Karahal block, Ward 14" className="field" />
        </Field>
        <Field label="Summary & field observations">
          <textarea
            rows={4}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Ground context, affected villages, responsible department…"
            className="field"
          />
        </Field>
      </Modal>

      {/* Attach Evidence */}
      <Modal
        open={Boolean(attachIssue)}
        onClose={() => setAttachIssue(null)}
        onSubmit={handleAttachEvidence}
        size="sm"
        eyebrow={attachIssue ? `AC ${attachIssue.constituency_no} · ${attachIssue.constituency_name}` : undefined}
        title="Attach evidence"
        description={attachIssue?.title}
        footer={
          <>
            <button type="button" onClick={() => setAttachIssue(null)} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={!evTitle.trim()} className="btn btn-primary">
              Save evidence
            </button>
          </>
        }
      >
        <Field label="Title">
          <input required value={evTitle} onChange={(e) => setEvTitle(e.target.value)} placeholder="e.g. RTI response, news report" className="field" />
        </Field>
        <Field label="Type">
          <select value={evType} onChange={(e) => setEvType(e.target.value as EvidenceType)} className="field">
            <option value="Document">Document</option>
            <option value="News">News</option>
            <option value="Photo">Photo</option>
            <option value="Source">Source</option>
          </select>
        </Field>
        <Field label="Source URL" hint="Optional. Linking a source does not mark it as verified.">
          <input type="url" value={evUrl} onChange={(e) => setEvUrl(e.target.value)} placeholder="https://…" className="field" />
        </Field>
        <Field label="Verification notes">
          <textarea rows={3} value={evNotes} onChange={(e) => setEvNotes(e.target.value)} placeholder="How was this checked? What still needs confirming?" className="field" />
        </Field>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this issue?"
        description={deleteTarget ? `“${deleteTarget.title}” will be removed. Linked evidence stays in the vault.` : ""}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        busy={busy}
      />
    </div>
  );
}
