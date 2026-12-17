"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Archive,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  LayoutGrid,
  Link2,
  Newspaper,
  Pencil,
  Plus,
  Rows3,
  Trash2,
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
  SearchInput,
  Segmented,
  SourceModeBadge,
} from "@/components/ui/primitives";
import { useOpsCollection } from "@/lib/hooks/useOpsCollection";
import type { DashboardSnapshot, EvidenceItem, EvidenceType, GroundIssue, StoryLead } from "@/types/mp-intel";

interface EvidenceVaultViewProps {
  snapshot: DashboardSnapshot;
  autoCreate?: boolean;
}

const EVIDENCE_TYPES: EvidenceType[] = ["News", "Document", "Photo", "Source"];

const TYPE_ICON: Record<EvidenceType, typeof Newspaper> = {
  News: Newspaper,
  Document: FileText,
  Photo: ImageIcon,
  Source: Link2,
};

function hostOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function formatDate(iso: string) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export function EvidenceVaultView({ snapshot, autoCreate = false }: EvidenceVaultViewProps) {
  const { items: evidence, busy, error, createItem, updateItem, deleteItem } = useOpsCollection<EvidenceItem>(
    "evidence",
    snapshot.evidence,
    snapshot.sourceMode,
    snapshot.constituencies
  );
  const { items: issues } = useOpsCollection<GroundIssue>("issues", snapshot.issues, snapshot.sourceMode, snapshot.constituencies);
  const { items: stories } = useOpsCollection<StoryLead>("stories", snapshot.stories, snapshot.sourceMode, snapshot.constituencies);

  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [linkFilter, setLinkFilter] = useState<"ALL" | "issue" | "story" | "none">("ALL");
  const [view, setView] = useState<"table" | "cards">("table");
  const [deleteTarget, setDeleteTarget] = useState<EvidenceItem | null>(null);

  const [formOpen, setFormOpen] = useState(autoCreate);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [constituencyNo, setConstituencyNo] = useState<number>(1);
  const [title, setTitle] = useState("");
  const [evidenceType, setEvidenceType] = useState<EvidenceType>("Document");
  const [sourceUrl, setSourceUrl] = useState("");
  const [notes, setNotes] = useState("");
  const [issueId, setIssueId] = useState<string>("");
  const [storyId, setStoryId] = useState<string>("");

  const issueById = useMemo(() => new Map(issues.map((i) => [i.id, i])), [issues]);
  const storyById = useMemo(() => new Map(stories.map((s) => [s.id, s])), [stories]);

  const typeCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const ev of evidence) counts[ev.evidence_type] = (counts[ev.evidence_type] || 0) + 1;
    return counts;
  }, [evidence]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return evidence.filter((ev) => {
      if (typeFilter !== "ALL" && ev.evidence_type !== typeFilter) return false;
      if (linkFilter === "issue" && !ev.issue_id) return false;
      if (linkFilter === "story" && !ev.story_id) return false;
      if (linkFilter === "none" && (ev.issue_id || ev.story_id)) return false;
      if (!q) return true;
      return (
        ev.title.toLowerCase().includes(q) ||
        ev.notes.toLowerCase().includes(q) ||
        ev.constituency_name.toLowerCase().includes(q) ||
        ev.source_url.toLowerCase().includes(q) ||
        String(ev.constituency_no) === q
      );
    });
  }, [evidence, query, typeFilter, linkFilter]);

  // Linkable issues/stories for the selected constituency first, then the rest.
  const sortedIssues = useMemo(
    () => [...issues].sort((a, b) => Number(b.constituency_no === constituencyNo) - Number(a.constituency_no === constituencyNo)),
    [issues, constituencyNo]
  );
  const sortedStories = useMemo(
    () => [...stories].sort((a, b) => Number(b.constituency_no === constituencyNo) - Number(a.constituency_no === constituencyNo)),
    [stories, constituencyNo]
  );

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
  useCreateIntent("evidence", openCreate, autoCreate);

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
    const ok = editingId ? await updateItem(editingId, payload) : Boolean(await createItem(payload));
    if (ok) setFormOpen(false);
  };

  const confirmDelete = async () => {
    if (deleteTarget && (await deleteItem(deleteTarget.id))) setDeleteTarget(null);
  };

  const LinkedTo = ({ ev }: { ev: EvidenceItem }) => {
    const iss = ev.issue_id ? issueById.get(ev.issue_id) : undefined;
    const sto = ev.story_id ? storyById.get(ev.story_id) : undefined;
    if (!iss && !sto) return <span className="text-[12px] text-fg-subtle">Not linked</span>;
    return (
      <div className="space-y-0.5 text-[12px]">
        {iss && (
          <Link href="/issues" className="block truncate text-fg-muted hover:text-fg" title={iss.title}>
            <span className="font-semibold text-fg-subtle">Issue</span> {iss.title}
          </Link>
        )}
        {sto && (
          <Link href="/stories" className="block truncate text-fg-muted hover:text-fg" title={sto.title}>
            <span className="font-semibold text-fg-subtle">Story</span> {sto.title}
          </Link>
        )}
      </div>
    );
  };

  const RowActions = ({ ev }: { ev: EvidenceItem }) => (
    <div className="flex items-center gap-0.5">
      <button type="button" onClick={() => openEdit(ev)} className="btn btn-ghost btn-icon btn-sm" aria-label={`Edit ${ev.title}`}>
        <Pencil className="h-3.5 w-3.5" />
      </button>
      <button type="button" onClick={() => setDeleteTarget(ev)} className="btn btn-ghost btn-danger btn-icon btn-sm" aria-label={`Delete ${ev.title}`}>
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Research"
        title="Evidence Vault"
        description="Documents, news reports, photos and sources collected for issues and stories. Items are recorded as collected; a source link is not a verification."
        meta={<SourceModeBadge mode={snapshot.sourceMode} />}
        actions={
          <>
            <Segmented
              label="View"
              value={view}
              onChange={setView}
              options={[
                { value: "table", label: "Table", icon: Rows3 },
                { value: "cards", label: "Cards", icon: LayoutGrid },
              ]}
            />
            <button type="button" onClick={openCreate} className="btn btn-primary">
              <Plus className="h-4 w-4" /> Add evidence
            </button>
          </>
        }
      />

      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by type">
        <button type="button" className="chip" aria-pressed={typeFilter === "ALL"} onClick={() => setTypeFilter("ALL")}>
          All <span className="chip-count">{evidence.length}</span>
        </button>
        {EVIDENCE_TYPES.map((t) => {
          const Icon = TYPE_ICON[t];
          return (
            <button key={t} type="button" className="chip" aria-pressed={typeFilter === t} onClick={() => setTypeFilter(typeFilter === t ? "ALL" : t)}>
              <Icon className="h-3.5 w-3.5" /> {t} <span className="chip-count">{typeCounts[t] ?? 0}</span>
            </button>
          );
        })}
      </div>

      <div className="card flex flex-wrap items-center gap-2 p-2.5">
        <SearchInput value={query} onChange={setQuery} placeholder="Search title, notes, seat # or URL…" className="min-w-[220px] flex-1" />
        <select aria-label="Linked to" value={linkFilter} onChange={(e) => setLinkFilter(e.target.value as typeof linkFilter)} className="field w-auto">
          <option value="ALL">Any link</option>
          <option value="issue">Linked to an issue</option>
          <option value="story">Linked to a story</option>
          <option value="none">Unlinked</option>
        </select>
        <span className="ml-auto px-1 text-[12px] text-fg-muted tabular">
          {filtered.length} of {evidence.length}
        </span>
      </div>

      <ErrorBanner message={error} />

      {filtered.length === 0 ? (
        <EmptyState
          icon={Archive}
          title={evidence.length === 0 ? "The vault is empty" : "No evidence matches these filters"}
          description="Add documents, news links, photos or sources and link them to the issue or story they support."
          action={
            <button type="button" className="btn btn-primary" onClick={openCreate}>
              <Plus className="h-4 w-4" /> Add evidence
            </button>
          }
        />
      ) : view === "table" ? (
        <div className="card overflow-x-auto">
          <table className="data-table min-w-[880px]">
            <thead>
              <tr>
                <th>Evidence</th>
                <th>Type</th>
                <th>Constituency</th>
                <th>Linked to</th>
                <th>Captured</th>
                <th>Source</th>
                <th className="w-20" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((ev) => {
                const Icon = TYPE_ICON[ev.evidence_type];
                return (
                  <tr key={ev.id}>
                    <td className="max-w-[320px]">
                      <div className="flex items-start gap-2.5">
                        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-surface-2 text-fg-muted">
                          <Icon className="h-3.5 w-3.5" />
                        </span>
                        <div className="min-w-0">
                          <div className="font-semibold text-fg">{ev.title}</div>
                          {ev.notes && <p className="line-clamp-1 text-[12px] text-fg-muted">{ev.notes}</p>}
                        </div>
                      </div>
                    </td>
                    <td>
                      <Badge>{ev.evidence_type}</Badge>
                    </td>
                    <td>
                      <Link href={`/constituencies/${ev.constituency_no}`} className="text-[13px] text-fg hover:text-accent-ink">
                        <span className="text-fg-subtle tabular">#{ev.constituency_no}</span> {ev.constituency_name}
                      </Link>
                    </td>
                    <td className="max-w-[220px]">
                      <LinkedTo ev={ev} />
                    </td>
                    <td className="whitespace-nowrap text-[12.5px] text-fg-muted tabular">{formatDate(ev.captured_at)}</td>
                    <td>
                      {ev.source_url ? (
                        <a href={ev.source_url} target="_blank" rel="noopener noreferrer" className="inline-flex max-w-[160px] items-center gap-1 truncate text-[12.5px] text-accent-ink hover:underline">
                          {hostOf(ev.source_url)} <ExternalLink className="h-3 w-3 shrink-0" />
                        </a>
                      ) : (
                        <span className="text-[12px] text-fg-subtle">No URL</span>
                      )}
                    </td>
                    <td>
                      <RowActions ev={ev} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <motion.div variants={staggerContainer} initial="hidden" animate="show" className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((ev) => {
            const Icon = TYPE_ICON[ev.evidence_type];
            return (
              <motion.article key={ev.id} variants={staggerItem} className="card flex flex-col p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-[12px] font-medium text-fg-muted">
                    <span className="flex h-7 w-7 items-center justify-center rounded-md bg-surface-2">
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                    {ev.evidence_type} · {formatDate(ev.captured_at)}
                  </span>
                  <RowActions ev={ev} />
                </div>
                <h3 className="mt-3 text-[14.5px] font-semibold leading-snug text-fg">{ev.title}</h3>
                {ev.notes && <p className="mt-1 line-clamp-3 text-[13px] leading-relaxed text-fg-muted">{ev.notes}</p>}
                <div className="mt-3">
                  <LinkedTo ev={ev} />
                </div>
                <div className="mt-auto flex items-center justify-between gap-2 border-t border-line pt-3" style={{ marginTop: "1rem" }}>
                  <Link href={`/constituencies/${ev.constituency_no}`} className="text-[12px] text-fg-muted hover:text-fg">
                    AC {ev.constituency_no} · {ev.constituency_name}
                  </Link>
                  {ev.source_url ? (
                    <a href={ev.source_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[12px] font-medium text-accent-ink hover:underline">
                      Open source <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : (
                    <span className="text-[12px] text-fg-subtle">No URL attached</span>
                  )}
                </div>
              </motion.article>
            );
          })}
        </motion.div>
      )}

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSubmit={handleSubmit}
        title={editingId ? "Edit evidence" : "Add evidence"}
        description="Record where this came from and what it supports."
        footer={
          <>
            <button type="button" onClick={() => setFormOpen(false)} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={busy || !title.trim()} className="btn btn-primary">
              {editingId ? "Save changes" : "Save to vault"}
            </button>
          </>
        }
      >
        <Field label="Constituency">
          <ConstituencySelect constituencies={snapshot.constituencies} value={constituencyNo} onChange={setConstituencyNo} />
        </Field>
        <Field label="Title">
          <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. RTI reply on PHC staffing" className="field" />
        </Field>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Field label="Type">
            <select value={evidenceType} onChange={(e) => setEvidenceType(e.target.value as EvidenceType)} className="field">
              {EVIDENCE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Source URL" className="sm:col-span-2">
            <input type="url" value={sourceUrl} onChange={(e) => setSourceUrl(e.target.value)} placeholder="https://…" className="field" />
          </Field>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Link to issue (optional)">
            <select value={issueId} onChange={(e) => setIssueId(e.target.value)} className="field">
              <option value="">None</option>
              {sortedIssues.map((i) => (
                <option key={i.id} value={i.id}>
                  #{i.constituency_no} · {i.title}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Link to story (optional)">
            <select value={storyId} onChange={(e) => setStoryId(e.target.value)} className="field">
              <option value="">None</option>
              {sortedStories.map((s) => (
                <option key={s.id} value={s.id}>
                  #{s.constituency_no} · {s.title}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <Field label="Notes" hint="Note how it was checked and what still needs confirming.">
          <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Context, date, credibility check…" className="field" />
        </Field>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Remove this evidence?"
        description={deleteTarget ? `“${deleteTarget.title}” will be deleted from the vault.` : ""}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        busy={busy}
      />
    </div>
  );
}
