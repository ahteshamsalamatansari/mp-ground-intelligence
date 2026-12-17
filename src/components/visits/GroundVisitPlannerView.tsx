"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useMemo, useState } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ListChecks,
  Map as MapIcon,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Target,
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
  SearchInput,
  Segmented,
  SourceModeBadge,
  VISIT_STATUS_TONE,
} from "@/components/ui/primitives";
import { useOpsCollection } from "@/lib/hooks/useOpsCollection";
import type { DashboardSnapshot, GroundVisit, VisitStatus } from "@/types/mp-intel";

const MPFieldMap = dynamic(() => import("@/components/visits/MPFieldMap").then((m) => m.MPFieldMap), {
  ssr: false,
  loading: () => (
    <div className="flex h-[380px] w-full animate-pulse items-center justify-center rounded-lg border border-line bg-surface-2 text-[13px] text-fg-muted sm:h-[480px]">
      Loading field map…
    </div>
  ),
});

interface GroundVisitPlannerViewProps {
  snapshot: DashboardSnapshot;
  autoCreate?: boolean;
}

const VISIT_STATUSES: VisitStatus[] = ["Planned", "In Field", "Completed", "Cancelled"];
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function formatVisitDate(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  return new Date(y, m - 1, d).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
}

export function GroundVisitPlannerView({ snapshot, autoCreate = false }: GroundVisitPlannerViewProps) {
  const { items: visits, busy, error, createItem, updateItem, deleteItem } = useOpsCollection<GroundVisit>(
    "visits",
    snapshot.visits,
    snapshot.sourceMode,
    snapshot.constituencies
  );

  const seatByNo = useMemo(() => new Map(snapshot.constituencies.map((c) => [c.no, c])), [snapshot.constituencies]);

  const [view, setView] = useState<"map" | "calendar" | "list">("map");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [showAllSeats, setShowAllSeats] = useState(true);
  const [focusedVisitId, setFocusedVisitId] = useState<string | null>(snapshot.visits[0]?.id ?? null);
  const [deleteTarget, setDeleteTarget] = useState<GroundVisit | null>(null);
  const [month, setMonth] = useState(() => {
    const first = [...snapshot.visits].sort((a, b) => a.visit_date.localeCompare(b.visit_date))[0]?.visit_date ?? todayIso();
    return first.slice(0, 7);
  });

  const [formOpen, setFormOpen] = useState(autoCreate);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [constituencyNo, setConstituencyNo] = useState<number>(1);
  const [visitDate, setVisitDate] = useState("2026-12-20");
  const [locationName, setLocationName] = useState("");
  const [lat, setLat] = useState<string>("25.67");
  const [lng, setLng] = useState<string>("76.69");
  const [contactName, setContactName] = useState("");
  const [contactRole, setContactRole] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [objective, setObjective] = useState("");
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState<VisitStatus>("Planned");

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const v of visits) counts[v.status] = (counts[v.status] || 0) + 1;
    return counts;
  }, [visits]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...visits]
      .sort((a, b) => a.visit_date.localeCompare(b.visit_date))
      .filter((v) => {
        if (statusFilter !== "ALL" && v.status !== statusFilter) return false;
        if (!q) return true;
        return (
          v.location_name.toLowerCase().includes(q) ||
          v.constituency_name.toLowerCase().includes(q) ||
          v.district.toLowerCase().includes(q) ||
          v.contact_name.toLowerCase().includes(q) ||
          v.objective.toLowerCase().includes(q) ||
          String(v.constituency_no) === q
        );
      });
  }, [visits, query, statusFilter]);

  const handleSeatChange = (no: number) => {
    setConstituencyNo(no);
    const seat = seatByNo.get(no);
    if (seat) {
      setLat(String(seat.lat));
      setLng(String(seat.lng));
    }
  };

  const openCreateAtSeat = useCallback(
    (no = 1, date?: string) => {
      const seat = seatByNo.get(no);
      setEditingId(null);
      setConstituencyNo(no);
      setVisitDate(date ?? todayIso());
      setLocationName(seat ? `${seat.name} field base` : "");
      setLat(seat ? String(seat.lat) : "23.25");
      setLng(seat ? String(seat.lng) : "77.41");
      setContactName("");
      setContactRole("");
      setContactPhone("");
      setObjective("");
      setNotes("");
      setStatus("Planned");
      setFormOpen(true);
    },
    [seatByNo]
  );
  useCreateIntent("visits", () => openCreateAtSeat(1), autoCreate);

  const openEdit = (v: GroundVisit) => {
    setEditingId(v.id);
    setConstituencyNo(v.constituency_no);
    setVisitDate(v.visit_date);
    setLocationName(v.location_name);
    setLat(String(v.lat));
    setLng(String(v.lng));
    setContactName(v.contact_name);
    setContactRole(v.contact_role);
    setContactPhone(v.contact_phone);
    setObjective(v.objective);
    setNotes(v.notes ?? "");
    setStatus(v.status);
    setFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!locationName.trim() || !visitDate) return;
    const parsedLat = Number.parseFloat(lat);
    const parsedLng = Number.parseFloat(lng);
    const seat = seatByNo.get(constituencyNo);
    const payload = {
      constituency_no: constituencyNo,
      visit_date: visitDate,
      location_name: locationName.trim(),
      lat: Number.isFinite(parsedLat) ? parsedLat : (seat?.lat ?? 23.25),
      lng: Number.isFinite(parsedLng) ? parsedLng : (seat?.lng ?? 77.41),
      contact_name: contactName.trim(),
      contact_role: contactRole.trim(),
      contact_phone: contactPhone.trim(),
      objective: objective.trim(),
      notes: notes.trim(),
      status,
    };
    if (editingId) {
      if (await updateItem(editingId, payload)) {
        setFocusedVisitId(editingId);
        setFormOpen(false);
      }
    } else {
      const created = await createItem(payload);
      if (created) {
        setFocusedVisitId(created.id);
        setFormOpen(false);
      }
    }
  };

  const confirmDelete = async () => {
    if (deleteTarget && (await deleteItem(deleteTarget.id))) setDeleteTarget(null);
  };

  /* ---------- calendar ---------- */
  const calendar = useMemo(() => {
    const [y, m] = month.split("-").map(Number);
    const first = new Date(y, m - 1, 1);
    const daysInMonth = new Date(y, m, 0).getDate();
    const offset = (first.getDay() + 6) % 7; // Monday first
    const cells: Array<{ iso: string; day: number } | null> = [];
    for (let i = 0; i < offset; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ iso: `${month}-${String(d).padStart(2, "0")}`, day: d });
    }
    while (cells.length % 7 !== 0) cells.push(null);
    const label = first.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
    return { cells, label };
  }, [month]);

  const visitsByDate = useMemo(() => {
    const map = new Map<string, GroundVisit[]>();
    for (const v of filtered) {
      const arr = map.get(v.visit_date) ?? [];
      arr.push(v);
      map.set(v.visit_date, arr);
    }
    return map;
  }, [filtered]);

  const shiftMonth = (delta: number) => {
    const [y, m] = month.split("-").map(Number);
    const d = new Date(y, m - 1 + delta, 1);
    setMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
  };

  const today = todayIso();

  const VisitRow = ({ v }: { v: GroundVisit }) => {
    const focused = v.id === focusedVisitId;
    return (
      <div
        className={`rounded-lg border p-3 transition-colors ${
          focused ? "border-accent/70 bg-accent/6" : "border-line bg-surface hover:border-line-strong"
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <button type="button" onClick={() => setFocusedVisitId(v.id)} className="min-w-0 text-left">
            <div className="flex items-center gap-2 text-[12px] text-fg-muted">
              <span className="font-semibold text-fg tabular">{formatVisitDate(v.visit_date)}</span>
              <Badge tone={VISIT_STATUS_TONE[v.status]} dot>
                {v.status}
              </Badge>
            </div>
            <div className="mt-1 text-[13.5px] font-semibold text-fg">{v.location_name}</div>
            <div className="text-[12px] text-fg-muted">
              AC {v.constituency_no} · {v.constituency_name}
              {v.district ? ` · ${v.district}` : ""}
            </div>
          </button>
          <div className="flex shrink-0 items-center gap-0.5">
            <button type="button" onClick={() => openEdit(v)} className="btn btn-ghost btn-icon btn-sm" aria-label={`Edit visit to ${v.location_name}`}>
              <Pencil className="h-3.5 w-3.5" />
            </button>
            <button type="button" onClick={() => setDeleteTarget(v)} className="btn btn-ghost btn-danger btn-icon btn-sm" aria-label={`Delete visit to ${v.location_name}`}>
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
        {v.objective && (
          <p className="mt-2 flex gap-1.5 text-[12.5px] leading-relaxed text-fg-muted">
            <Target className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {v.objective}
          </p>
        )}
        {focused && v.notes && (
          <p className="mt-2 rounded-md bg-surface-2 p-2 text-[12.5px] leading-relaxed text-fg">
            <span className="font-semibold">Field notes: </span>
            {v.notes}
          </p>
        )}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2 text-[12px]">
          <span className="inline-flex items-center gap-1.5 text-fg-muted">
            <UserRound className="h-3.5 w-3.5" />
            {v.contact_name || "No contact"}
            {v.contact_role ? ` · ${v.contact_role}` : ""}
          </span>
          <div className="flex items-center gap-2">
            {v.contact_phone && (
              <a href={`tel:${v.contact_phone}`} className="inline-flex items-center gap-1 font-medium text-accent-ink hover:underline">
                <Phone className="h-3 w-3" /> Call
              </a>
            )}
            <select
              aria-label={`Status for visit to ${v.location_name}`}
              value={v.status}
              onChange={(e) => updateItem(v.id, { status: e.target.value })}
              className="field h-7 w-auto pr-7 text-[12px]"
            >
              {VISIT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Production"
        title="Ground Visits"
        description="Plan field trips, keep local contacts and interview notes together, and track each visit from planned to completed."
        meta={<SourceModeBadge mode={snapshot.sourceMode} />}
        actions={
          <>
            <Segmented
              label="View"
              value={view}
              onChange={setView}
              options={[
                { value: "map", label: "Map", icon: MapIcon },
                { value: "calendar", label: "Calendar", icon: CalendarDays },
                { value: "list", label: "List", icon: ListChecks },
              ]}
            />
            <button type="button" onClick={() => openCreateAtSeat(1)} className="btn btn-primary">
              <Plus className="h-4 w-4" /> Schedule visit
            </button>
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by status">
          <button type="button" className="chip" aria-pressed={statusFilter === "ALL"} onClick={() => setStatusFilter("ALL")}>
            All <span className="chip-count">{visits.length}</span>
          </button>
          {VISIT_STATUSES.map((s) => (
            <button key={s} type="button" className="chip" aria-pressed={statusFilter === s} onClick={() => setStatusFilter(statusFilter === s ? "ALL" : s)}>
              {s} <span className="chip-count">{statusCounts[s] ?? 0}</span>
            </button>
          ))}
        </div>
        <SearchInput value={query} onChange={setQuery} placeholder="Search place, seat, contact or objective…" className="ml-auto w-full sm:w-72" />
      </div>

      <ErrorBanner message={error} />

      {view === "map" && (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
          <div className="card space-y-3 p-3 xl:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2 px-1">
              <div className="flex flex-wrap items-center gap-3 text-[12px] text-fg-muted">
                {VISIT_STATUSES.map((s) => (
                  <span key={s} className="inline-flex items-center gap-1.5">
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${
                        s === "Planned" ? "bg-accent" : s === "In Field" ? "bg-info" : s === "Completed" ? "bg-success" : "bg-fg-subtle"
                      }`}
                    />
                    {s}
                  </span>
                ))}
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 text-[12px] text-fg-muted">
                <input type="checkbox" checked={showAllSeats} onChange={(e) => setShowAllSeats(e.target.checked)} className="accent-[var(--accent)]" />
                Show all 230 seats
              </label>
            </div>
            <MPFieldMap
              constituencies={snapshot.constituencies}
              visits={filtered}
              showAllSeats={showAllSeats}
              focusedVisitId={focusedVisitId}
              onSelectVisit={(v) => setFocusedVisitId(v.id)}
              onScheduleAtSeat={(no) => openCreateAtSeat(no)}
            />
            <p className="px-1 text-[11.5px] text-fg-subtle">
              Click any constituency boundary or seat marker to plan a visit there. Boundaries: 226 assembly polygons (Indore-2 to Indore-5 shown as markers).
            </p>
          </div>
          <div className="space-y-2 xl:col-span-5 xl:max-h-[620px] xl:overflow-y-auto xl:pr-1">
            {filtered.length === 0 ? (
              <EmptyState icon={MapPin} title="No visits match" description="Schedule a visit or adjust the filters." />
            ) : (
              filtered.map((v) => <VisitRow key={v.id} v={v} />)
            )}
          </div>
        </div>
      )}

      {view === "calendar" && (
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <h2 className="text-[15px] font-semibold text-fg">{calendar.label}</h2>
            <div className="flex items-center gap-1">
              <button type="button" className="btn btn-ghost btn-icon btn-sm" onClick={() => shiftMonth(-1)} aria-label="Previous month">
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setMonth(today.slice(0, 7))}>
                Today
              </button>
              <button type="button" className="btn btn-ghost btn-icon btn-sm" onClick={() => shiftMonth(1)} aria-label="Next month">
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <div className="grid min-w-[720px] grid-cols-7">
              {WEEKDAYS.map((d) => (
                <div key={d} className="border-b border-line bg-surface-2 px-2 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-fg-muted">
                  {d}
                </div>
              ))}
              {calendar.cells.map((cell, i) => {
                const dayVisits = cell ? visitsByDate.get(cell.iso) ?? [] : [];
                const isToday = cell?.iso === today;
                return (
                  <div
                    key={i}
                    className={`group min-h-[104px] border-b border-r border-line p-1.5 ${cell ? "" : "bg-surface-2/40"} ${i % 7 === 6 ? "border-r-0" : ""}`}
                  >
                    {cell && (
                      <>
                        <div className="flex items-center justify-between">
                          <span
                            className={`flex h-6 w-6 items-center justify-center rounded-full text-[12px] tabular ${
                              isToday ? "bg-accent font-bold text-accent-fg" : "text-fg-muted"
                            }`}
                          >
                            {cell.day}
                          </span>
                          <button
                            type="button"
                            onClick={() => openCreateAtSeat(1, cell.iso)}
                            className="btn btn-ghost btn-icon btn-sm opacity-0 transition-opacity focus:opacity-100 group-hover:opacity-100"
                            aria-label={`Schedule a visit on ${cell.iso}`}
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <div className="mt-1 space-y-1">
                          {dayVisits.map((v) => (
                            <button
                              key={v.id}
                              type="button"
                              onClick={() => openEdit(v)}
                              className={`block w-full truncate rounded px-1.5 py-1 text-left text-[11.5px] font-medium ${
                                v.status === "Completed"
                                  ? "bg-success/12 text-success-ink"
                                  : v.status === "In Field"
                                    ? "bg-info/12 text-info-ink"
                                    : v.status === "Cancelled"
                                      ? "bg-surface-2 text-fg-subtle line-through"
                                      : "bg-accent/14 text-accent-ink"
                              }`}
                              title={`${v.location_name} · AC ${v.constituency_no} ${v.constituency_name}`}
                            >
                              {v.location_name}
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {view === "list" &&
        (filtered.length === 0 ? (
          <EmptyState icon={MapPin} title="No visits match" description="Schedule a visit or adjust the filters." />
        ) : (
          <div className="card overflow-x-auto">
            <table className="data-table min-w-[860px]">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Location</th>
                  <th>Constituency</th>
                  <th>Contact</th>
                  <th>Objective</th>
                  <th>Status</th>
                  <th className="w-20" />
                </tr>
              </thead>
              <tbody>
                {filtered.map((v) => (
                  <tr key={v.id}>
                    <td className="whitespace-nowrap font-semibold text-fg tabular">{formatVisitDate(v.visit_date)}</td>
                    <td className="font-medium text-fg">{v.location_name}</td>
                    <td>
                      <Link href={`/constituencies/${v.constituency_no}`} className="text-fg hover:text-accent-ink">
                        <span className="text-fg-subtle tabular">#{v.constituency_no}</span> {v.constituency_name}
                      </Link>
                    </td>
                    <td className="text-[12.5px] text-fg-muted">
                      {v.contact_name || "—"}
                      {v.contact_phone && (
                        <a href={`tel:${v.contact_phone}`} className="ml-1.5 text-accent-ink hover:underline">
                          {v.contact_phone}
                        </a>
                      )}
                    </td>
                    <td className="max-w-[280px] text-[12.5px] text-fg-muted">
                      <span className="line-clamp-2">{v.objective || "—"}</span>
                    </td>
                    <td>
                      <Badge tone={VISIT_STATUS_TONE[v.status]} dot>
                        {v.status}
                      </Badge>
                    </td>
                    <td>
                      <div className="flex items-center gap-0.5">
                        <button type="button" onClick={() => openEdit(v)} className="btn btn-ghost btn-icon btn-sm" aria-label={`Edit visit to ${v.location_name}`}>
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button type="button" onClick={() => setDeleteTarget(v)} className="btn btn-ghost btn-danger btn-icon btn-sm" aria-label={`Delete visit to ${v.location_name}`}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSubmit={handleSubmit}
        size="lg"
        title={editingId ? "Edit ground visit" : "Schedule a ground visit"}
        description="Where you are going, who you will meet, and what you need to come back with."
        footer={
          <>
            <button type="button" onClick={() => setFormOpen(false)} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={busy || !locationName.trim()} className="btn btn-primary">
              {editingId ? "Save changes" : "Schedule visit"}
            </button>
          </>
        }
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Field label="Constituency" className="sm:col-span-2">
            <ConstituencySelect constituencies={snapshot.constituencies} value={constituencyNo} onChange={handleSeatChange} />
          </Field>
          <Field label="Visit date">
            <input type="date" required value={visitDate} onChange={(e) => setVisitDate(e.target.value)} className="field" />
          </Field>
        </div>
        <Field label="Location / village / landmark">
          <input required value={locationName} onChange={(e) => setLocationName(e.target.value)} placeholder="e.g. Badoda mandi & Kuno bridge" className="field" />
        </Field>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Field label="Latitude" hint="Defaults to the seat centroid">
            <input inputMode="decimal" value={lat} onChange={(e) => setLat(e.target.value)} className="field tabular" />
          </Field>
          <Field label="Longitude">
            <input inputMode="decimal" value={lng} onChange={(e) => setLng(e.target.value)} className="field tabular" />
          </Field>
          <Field label="Status">
            <select value={status} onChange={(e) => setStatus(e.target.value as VisitStatus)} className="field">
              {VISIT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Field label="Contact name">
            <input value={contactName} onChange={(e) => setContactName(e.target.value)} className="field" />
          </Field>
          <Field label="Role">
            <input value={contactRole} onChange={(e) => setContactRole(e.target.value)} placeholder="e.g. Sarpanch" className="field" />
          </Field>
          <Field label="Phone">
            <input type="tel" value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} className="field" />
          </Field>
        </div>
        <Field label="Objective & follow-up tasks">
          <textarea rows={2} value={objective} onChange={(e) => setObjective(e.target.value)} placeholder="Interviews, footage, documents to collect…" className="field" />
        </Field>
        <Field label="Field notes & observations">
          <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Interview notes, observations, what to verify next…" className="field" />
        </Field>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this visit?"
        description={deleteTarget ? `The visit to ${deleteTarget.location_name} on ${deleteTarget.visit_date} will be removed.` : ""}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        busy={busy}
      />
    </div>
  );
}
