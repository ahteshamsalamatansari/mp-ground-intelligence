"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useMemo, useState } from "react";
import {
  Calendar,
  Layers,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Search,
  Trash2,
  UserCheck,
  X,
} from "lucide-react";
import { ConstituencySelect } from "@/components/ops/ConstituencySelect";
import { AppShell } from "@/components/shell/AppShell";
import { useOpsCollection } from "@/lib/hooks/useOpsCollection";
import type {
  DashboardSnapshot,
  GroundVisit,
  VisitStatus,
} from "@/types/mp-intel";

const MPFieldMap = dynamic(
  () => import("@/components/visits/MPFieldMap").then((m) => m.MPFieldMap),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-[380px] sm:h-[460px] rounded border border-[#242424] bg-[#0a0a0a] flex items-center justify-center font-mono-tech text-xs text-[#8a8a8a]">
        LOADING LEAFLET FIELD MAP...
      </div>
    ),
  }
);

interface GroundVisitPlannerViewProps {
  snapshot: DashboardSnapshot;
}

const VISIT_STATUSES: VisitStatus[] = [
  "Planned",
  "In Field",
  "Completed",
  "Cancelled",
];

const STATUS_STYLE: Record<VisitStatus, string> = {
  Planned: "bg-[#ff8800]/15 text-[#ff8800]",
  "In Field": "bg-[#22c55e]/15 text-[#22c55e]",
  Completed: "bg-[#38bdf8]/15 text-[#38bdf8]",
  Cancelled: "bg-[#262626] text-[#9ca3af]",
};

export function GroundVisitPlannerView({
  snapshot,
}: GroundVisitPlannerViewProps) {
  const { items: visits, busy, error, createItem, updateItem, deleteItem } =
    useOpsCollection<GroundVisit>(
      "visits",
      snapshot.visits,
      snapshot.sourceMode,
      snapshot.constituencies
    );

  const seatByNo = useMemo(
    () => new Map(snapshot.constituencies.map((c) => [c.no, c])),
    [snapshot.constituencies]
  );

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [showAllSeats, setShowAllSeats] = useState(true);
  const [focusedVisitId, setFocusedVisitId] = useState<string | null>(
    snapshot.visits[0]?.id ?? null
  );

  // Modal Form state
  const [formOpen, setFormOpen] = useState(false);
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
    for (const v of visits) {
      counts[v.status] = (counts[v.status] || 0) + 1;
    }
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
    (no = 1) => {
      const seat = seatByNo.get(no);
      setEditingId(null);
      setConstituencyNo(no);
      setVisitDate(new Date().toISOString().slice(0, 10));
      setLocationName(seat ? `${seat.name} Field Base` : "");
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
      const ok = await updateItem(editingId, payload);
      if (ok) {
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

  return (
    <AppShell
      sourceMode={snapshot.sourceMode}
      constituencies={snapshot.constituencies}
      counts={{
        constituencies: snapshot.constituencies.length,
        issues: snapshot.issues.length,
        stories: snapshot.stories.length,
        visits: visits.length,
        evidence: snapshot.evidence.length,
        episodes: snapshot.episodes.length,
      }}
    >
      <div className="max-w-[1440px] mx-auto space-y-4">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#242424] pb-4">
          <div>
            <div className="font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[#ff8800]">
              Hour 4 // Field Logistics &amp; Leaflet Map
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
              Ground Visit Planner
            </h1>
            <p className="text-xs sm:text-sm text-[#8a8a8a] mt-1">
              Coordinate field shoots, local fixer contacts, visit notes, and
              geo-pinned itineraries across all 230 MP constituencies.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowAllSeats((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-md border font-mono-tech text-xs transition-colors ${
                showAllSeats
                  ? "border-[#ff8800]/50 bg-[#ff8800]/10 text-[#ff8800]"
                  : "border-[#242424] bg-[#111111] text-[#9ca3af]"
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              230 Seat Pins: {showAllSeats ? "ON" : "OFF"}
            </button>
            <button
              type="button"
              onClick={() => openCreateAtSeat(1)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#ff8800] text-black font-mono-tech text-xs font-semibold hover:bg-[#ff9b26] transition-colors shrink-0"
            >
              <Plus className="h-4 w-4" /> Plan Visit
            </button>
          </div>
        </div>

        {/* Map + Itinerary Split */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          {/* Interactive Leaflet Map */}
          <div className="xl:col-span-7 rounded-md border border-[#242424] bg-[#111111] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-sm font-bold text-white">
                  Madhya Pradesh Field Operations Map
                </h2>
                <p className="font-mono-tech text-[11px] text-[#8a8a8a]">
                  Click any constituency dot to schedule a visit, or click a
                  visit pin to inspect.
                </p>
              </div>
              <div className="flex items-center gap-3 font-mono-tech text-[10px]">
                <span className="flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#ff8800]" />
                  Planned
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#22c55e]" />
                  In Field
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#38bdf8]" />
                  Completed
                </span>
              </div>
            </div>

            <MPFieldMap
              constituencies={snapshot.constituencies}
              visits={filtered}
              showAllSeats={showAllSeats}
              focusedVisitId={focusedVisitId}
              onSelectVisit={(v) => setFocusedVisitId(v.id)}
              onScheduleAtSeat={(no) => openCreateAtSeat(no)}
            />
          </div>

          {/* Right Panel: Filters + Visit Records */}
          <div className="xl:col-span-5 space-y-3">
            {/* Status Filter Chips */}
            <div className="flex flex-wrap gap-1.5 font-mono-tech text-[11px]">
              <button
                type="button"
                onClick={() => setStatusFilter("ALL")}
                className={`px-2.5 py-1 rounded border ${
                  statusFilter === "ALL"
                    ? "border-[#ff8800] bg-[#ff8800]/15 text-[#ff8800]"
                    : "border-[#242424] bg-[#111111] text-[#9ca3af]"
                }`}
              >
                All ({visits.length})
              </button>
              {VISIT_STATUSES.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() =>
                    setStatusFilter(statusFilter === st ? "ALL" : st)
                  }
                  className={`px-2.5 py-1 rounded border ${
                    statusFilter === st
                      ? "border-[#ff8800] bg-[#ff8800]/15 text-[#ff8800]"
                      : "border-[#242424] bg-[#111111] text-[#9ca3af]"
                  }`}
                >
                  {st} ({statusCounts[st] ?? 0})
                </button>
              ))}
            </div>

            {/* Search */}
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-[#6b7280] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter by location, seat, contact, or objective..."
                className="w-full h-9 rounded border border-[#242424] bg-[#111111] pl-9 pr-3 text-xs text-white placeholder:text-[#545454] font-mono-tech focus:outline-none focus:border-[#ff8800]"
              />
            </div>

            {error && (
              <div className="rounded border border-[#ef4444]/40 bg-[#ef4444]/10 px-3 py-2 font-mono-tech text-xs text-[#fca5a5]">
                {error}
              </div>
            )}

            {/* Visit Cards List */}
            <div className="space-y-2.5 max-h-[430px] overflow-y-auto pr-1">
              {filtered.map((v) => {
                const isFocused = focusedVisitId === v.id;
                return (
                  <div
                    key={v.id}
                    onClick={() => setFocusedVisitId(v.id)}
                    className={`cursor-pointer rounded-md border p-3.5 transition-colors space-y-2.5 ${
                      isFocused
                        ? "border-[#ff8800] bg-[#161616]"
                        : "border-[#242424] bg-[#111111] hover:border-[#3a3a3a]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5 font-mono-tech text-[10px]">
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#0a0a0a] border border-[#242424] text-white">
                          <Calendar className="h-3 w-3 text-[#ff8800]" />
                          {v.visit_date}
                        </span>
                        <Link
                          href={`/constituencies/${v.constituency_no}`}
                          onClick={(e) => e.stopPropagation()}
                          className="px-1.5 py-0.5 rounded bg-[#ff8800]/15 text-[#ff8800] hover:underline"
                        >
                          #{v.constituency_no} {v.constituency_name}
                        </Link>
                        <span
                          className={`px-1.5 py-0.5 rounded ${STATUS_STYLE[v.status]}`}
                        >
                          {v.status}
                        </span>
                      </div>

                      <div
                        className="flex items-center gap-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => openEdit(v)}
                          className="p-1 rounded border border-[#242424] text-[#9ca3af] hover:text-white hover:border-[#ff8800]"
                          aria-label="Edit visit"
                        >
                          <Pencil className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteItem(v.id)}
                          className="p-1 rounded border border-[#242424] text-[#9ca3af] hover:text-[#ef4444] hover:border-[#ef4444]"
                          aria-label="Delete visit"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>

                    <div>
                      <div className="font-display text-sm font-bold text-white flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-[#ff8800] shrink-0" />
                        <span>{v.location_name}</span>
                      </div>
                      {v.objective && (
                        <p className="text-xs text-[#9ca3af] mt-1 leading-relaxed">
                          {v.objective}
                        </p>
                      )}
                      {v.notes && (
                        <p className="text-[11px] text-[#d1d5db] mt-1.5 rounded border border-[#242424] bg-[#0a0a0a] px-2.5 py-1.5">
                          <span className="font-mono-tech text-[#8a8a8a]">
                            Field Note:{" "}
                          </span>
                          {v.notes}
                        </p>
                      )}
                    </div>

                    <div className="border-t border-[#1e1e1e] pt-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <div className="flex items-center gap-2 text-[#d1d5db]">
                        <UserCheck className="h-3.5 w-3.5 text-[#22c55e]" />
                        <span>{v.contact_name || "No contact assigned"}</span>
                        {v.contact_role && (
                          <span className="text-[#6b7280]">
                            ({v.contact_role})
                          </span>
                        )}
                      </div>
                      {v.contact_phone && (
                        <a
                          href={`tel:${v.contact_phone}`}
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 font-mono-tech text-[#ff8800] hover:underline"
                        >
                          <Phone className="h-3 w-3" />
                          {v.contact_phone}
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}

              {filtered.length === 0 && (
                <div className="rounded-md border border-[#242424] bg-[#111111] p-6 text-center font-mono-tech text-xs text-[#8a8a8a]">
                  No visits found. Click any seat pin on the map or &quot;Plan
                  Visit&quot; to add one.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Create / Edit Visit Modal */}
        {formOpen && (
          <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
            <form
              onSubmit={handleSubmit}
              className="w-full max-w-xl rounded-md border border-[#242424] bg-[#111111] p-5 space-y-3 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between border-b border-[#242424] pb-3">
                <h2 className="font-display text-lg font-bold text-white">
                  {editingId ? "Edit Ground Visit" : "Schedule Ground Visit"}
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
                    onChange={handleSeatChange}
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-mono-tech text-[10px] uppercase text-[#8a8a8a]">
                    Visit Date &amp; Status
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="date"
                      required
                      value={visitDate}
                      onChange={(e) => setVisitDate(e.target.value)}
                      className="h-9 rounded border border-[#242424] bg-[#0a0a0a] px-2 text-xs text-white font-mono-tech"
                    />
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value as VisitStatus)}
                      className="h-9 rounded border border-[#242424] bg-[#0a0a0a] px-2 text-xs text-white font-mono-tech"
                    >
                      {VISIT_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="sm:col-span-1 space-y-1">
                  <label className="font-mono-tech text-[10px] uppercase text-[#8a8a8a]">
                    Location Name
                  </label>
                  <input
                    required
                    value={locationName}
                    onChange={(e) => setLocationName(e.target.value)}
                    placeholder="Town, block, or spot"
                    className="w-full h-9 rounded border border-[#242424] bg-[#0a0a0a] px-3 text-xs text-white focus:outline-none focus:border-[#ff8800]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-mono-tech text-[10px] uppercase text-[#8a8a8a]">
                    Latitude
                  </label>
                  <input
                    value={lat}
                    onChange={(e) => setLat(e.target.value)}
                    className="w-full h-9 rounded border border-[#242424] bg-[#0a0a0a] px-3 text-xs text-white font-mono-tech"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-mono-tech text-[10px] uppercase text-[#8a8a8a]">
                    Longitude
                  </label>
                  <input
                    value={lng}
                    onChange={(e) => setLng(e.target.value)}
                    className="w-full h-9 rounded border border-[#242424] bg-[#0a0a0a] px-3 text-xs text-white font-mono-tech"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="space-y-1">
                  <label className="font-mono-tech text-[10px] uppercase text-[#8a8a8a]">
                    Local Contact Name
                  </label>
                  <input
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="Fixer / Sarpanch / Stringer"
                    className="w-full h-9 rounded border border-[#242424] bg-[#0a0a0a] px-3 text-xs text-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-mono-tech text-[10px] uppercase text-[#8a8a8a]">
                    Role
                  </label>
                  <input
                    value={contactRole}
                    onChange={(e) => setContactRole(e.target.value)}
                    placeholder="e.g., Block Reporter"
                    className="w-full h-9 rounded border border-[#242424] bg-[#0a0a0a] px-3 text-xs text-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-mono-tech text-[10px] uppercase text-[#8a8a8a]">
                    Phone
                  </label>
                  <input
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder="+91 ..."
                    className="w-full h-9 rounded border border-[#242424] bg-[#0a0a0a] px-3 text-xs text-white font-mono-tech"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-mono-tech text-[10px] uppercase text-[#8a8a8a]">
                  Visit Objective
                </label>
                <textarea
                  rows={2}
                  value={objective}
                  onChange={(e) => setObjective(e.target.value)}
                  placeholder="Interviews, site footage, document verification..."
                  className="w-full rounded border border-[#242424] bg-[#0a0a0a] p-2.5 text-xs text-white focus:outline-none focus:border-[#ff8800]"
                />
              </div>

              <div className="space-y-1">
                <label className="font-mono-tech text-[10px] uppercase text-[#8a8a8a]">
                  Ground Field Notes
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Observations logged during or after the visit..."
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
                  {editingId ? "Save Changes" : "Schedule Visit"}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </AppShell>
  );
}
