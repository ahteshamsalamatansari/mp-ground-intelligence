"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useCallback, useMemo, useState, useSyncExternalStore } from "react";
import {
  ArrowDown,
  ArrowUp,
  CalendarCheck,
  CalendarDays,
  Check,
  ChevronDown,
  Download,
  Flag,
  Home,
  Info,
  Landmark,
  Loader2,
  MapPinned,
  Route,
  RotateCcw,
  Timer,
  TriangleAlert,
} from "lucide-react";
import { GEO_BUNDLE, projectLatLng } from "@/components/map/MPGeoMap";
import { Badge, ErrorBanner, PageHeader, Segmented, SectionCard, SourceModeBadge, StatCard } from "@/components/ui/primitives";
import { COMMISSIONERATE_DISTRICTS, DISTRICT_ADMIN } from "@/lib/administration";
import {
  BELTS,
  BELT_BY_ID,
  DEFAULT_BELT_ORDER,
  ROAD_FACTOR,
  buildPlan,
  findCoordDiscrepancies,
  routingPoint,
  type PlanDay,
} from "@/lib/belt-plan";
import { getPartyColor } from "@/lib/constituency-utils";
import { useOpsCollection } from "@/lib/hooks/useOpsCollection";
import type { DashboardSnapshot, GroundVisit } from "@/types/mp-intel";

const SETTINGS_KEY = "mpgi-belt-plan";
const SETTINGS_EVENT = "mpgi-belt-plan-change";

interface Settings {
  homeSeatNo: number;
  beltOrder: string[];
  seatsPerDay: number;
  startDate: string;
  restDayOfWeek: number | null;
  returnHome: boolean;
  avgSpeedKmh: number;
}

function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

const DEFAULTS: Omit<Settings, "startDate"> = {
  homeSeatNo: 180,
  beltOrder: DEFAULT_BELT_ORDER,
  seatsPerDay: 3,
  restDayOfWeek: 0,
  returnHome: true,
  avgSpeedKmh: 40,
};

function useSettings() {
  const raw = useSyncExternalStore(
    (cb) => {
      const on = () => cb();
      window.addEventListener("storage", on);
      window.addEventListener(SETTINGS_EVENT, on);
      return () => {
        window.removeEventListener("storage", on);
        window.removeEventListener(SETTINGS_EVENT, on);
      };
    },
    () => window.localStorage.getItem(SETTINGS_KEY),
    () => null
  );
  const settings = useMemo<Settings | null>(() => {
    if (typeof window === "undefined") return null;
    let parsed: Partial<Settings> = {};
    try {
      parsed = raw ? (JSON.parse(raw) as Partial<Settings>) : {};
    } catch {
      parsed = {};
    }
    const order = Array.isArray(parsed.beltOrder) ? parsed.beltOrder.filter((id) => BELT_BY_ID.has(id)) : [];
    for (const id of DEFAULT_BELT_ORDER) if (!order.includes(id)) order.push(id);
    return { ...DEFAULTS, startDate: todayIso(), ...parsed, beltOrder: order };
  }, [raw]);
  const update = useCallback(
    (patch: Partial<Settings>) => {
      const next = { ...(settings ?? { ...DEFAULTS, startDate: todayIso() }), ...patch };
      window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event(SETTINGS_EVENT));
    },
    [settings]
  );
  const reset = useCallback(() => {
    window.localStorage.removeItem(SETTINGS_KEY);
    window.dispatchEvent(new Event(SETTINGS_EVENT));
  }, []);
  return { settings, update, reset };
}

const fmtDate = (iso: string, opts: Intl.DateTimeFormatOptions = { weekday: "short", day: "numeric", month: "short" }) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-IN", opts);
};
const km = (n: number) => `${Math.round(n).toLocaleString("en-IN")} km`;
const hrs = (h: number) => (h < 1 ? `${Math.round(h * 60)} min` : `${h.toFixed(1)} h`);

export function TravelPlanView({ snapshot }: { snapshot: DashboardSnapshot }) {
  const { settings, update, reset } = useSettings();
  const { items: visits, busy, error, createItem } = useOpsCollection<GroundVisit>(
    "visits",
    snapshot.visits,
    snapshot.sourceMode,
    snapshot.constituencies
  );

  const plan = useMemo(() => (settings ? buildPlan(snapshot.constituencies, settings) : null), [snapshot.constituencies, settings]);
  const discrepancies = useMemo(() => findCoordDiscrepancies(snapshot.constituencies), [snapshot.constituencies]);
  const seatsSorted = useMemo(() => [...snapshot.constituencies].sort((a, b) => a.no - b.no), [snapshot.constituencies]);

  const [beltFilter, setBeltFilter] = useState<string>("ALL");
  const [openDay, setOpenDay] = useState<number | null>(1);
  const [scheduling, setScheduling] = useState<number | null>(null);

  const scheduled = useMemo(() => new Set(visits.map((v) => `${v.constituency_no}|${v.visit_date}`)), [visits]);

  const scheduleDay = async (day: PlanDay) => {
    if (!plan) return;
    setScheduling(day.index);
    const belt = BELT_BY_ID.get(day.beltId)!;
    for (const stop of day.stops) {
      if (scheduled.has(`${stop.seat.no}|${day.date}`)) continue;
      const p = routingPoint(stop.seat);
      await createItem({
        constituency_no: stop.seat.no,
        visit_date: day.date,
        location_name: `${stop.seat.name} AC, ${stop.seat.primary_district}`,
        lat: Number(p.lat.toFixed(5)),
        lng: Number(p.lng.toFixed(5)),
        contact_name: "",
        contact_role: "",
        contact_phone: "",
        objective: `${belt.name} belt tour, day ${day.index}`,
        notes: `Belt travel plan from ${plan.home.name} (${plan.home.no}). Leg ≈ ${Math.round(stop.legKm)} km. Night halt: ${day.halt}.`,
        status: "Planned",
      });
    }
    setScheduling(null);
  };

  const exportCsv = () => {
    if (!plan) return;
    const rows = [["Day", "Date", "Belt", "Seat No", "Seat", "District", "Reserved", "MLA", "Party", "Leg km (est.)", "Night halt"]];
    for (const d of plan.days)
      for (const s of d.stops)
        rows.push([
          String(d.index),
          d.date,
          BELT_BY_ID.get(d.beltId)!.name,
          String(s.seat.no),
          s.seat.name,
          s.seat.primary_district,
          s.seat.reserved_for,
          s.seat.current_mla,
          s.seat.current_party,
          String(Math.round(s.legKm)),
          d.halt,
        ]);
    const csv = rows.map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `mp-belt-travel-plan-from-${plan.home.no}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const moveBelt = (id: string, dir: -1 | 1) => {
    if (!settings) return;
    const order = [...settings.beltOrder];
    const i = order.indexOf(id);
    const j = i + dir;
    if (j < 0 || j >= order.length) return;
    [order[i], order[j]] = [order[j], order[i]];
    update({ beltOrder: order });
  };

  const days = plan ? plan.days.filter((d) => beltFilter === "ALL" || d.beltId === beltFilter) : [];
  const activeDay = plan?.days.find((d) => d.index === openDay) ?? null;
  const daysScheduled = plan ? plan.days.filter((d) => d.stops.every((s) => scheduled.has(`${s.seat.no}|${d.date}`))).length : 0;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Production"
        title="Belt Travel Plan"
        description={
          plan
            ? `A route that covers all ${snapshot.constituencies.length} assemblies one belt at a time, starting from ${plan.home.name} (${plan.home.no}). Change the pace, start date or belt order and the itinerary updates.`
            : "Plan a route that covers every assembly constituency, one regional belt at a time."
        }
        meta={<SourceModeBadge mode={snapshot.sourceMode} />}
        actions={
          <>
            <button type="button" className="btn btn-secondary" onClick={exportCsv} disabled={!plan}>
              <Download className="h-4 w-4" /> Export CSV
            </button>
            <Link href="/visits" className="btn btn-primary">
              <CalendarCheck className="h-4 w-4" /> Ground Visits
            </Link>
          </>
        }
      />

      <ErrorBanner message={error} />

      {!settings || !plan ? (
        <div className="card h-[420px] animate-pulse" aria-busy="true" aria-label="Building travel plan" />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            <StatCard label="Assemblies covered" value={plan.days.reduce((s, d) => s + d.stops.length, 0)} context={`${BELTS.length} belts · ${snapshot.districts.length} districts`} icon={MapPinned} accent />
            <StatCard label="Field days" value={plan.days.length} context={`${settings.seatsPerDay} seats a day${settings.restDayOfWeek === 0 ? ", Sundays off" : ""}`} icon={CalendarDays} />
            <StatCard label="Estimated road distance" value={km(plan.totalKm)} context={settings.returnHome ? `incl. ${km(plan.returnKm)} back to base` : "one way, no return leg"} icon={Route} />
            <StatCard label="Drive time" value={hrs(plan.totalKm / settings.avgSpeedKmh)} context={`at ${settings.avgSpeedKmh} km/h average`} icon={Timer} />
            <StatCard label="Tour ends" value={plan.endDate ? fmtDate(plan.endDate, { day: "numeric", month: "short" }) : "—"} context={`${daysScheduled} of ${plan.days.length} days in Ground Visits`} icon={Flag} />
          </div>

          <div className="grid gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(340px,1fr)]">
            <SectionCard
              title="Route map"
              icon={Route}
              description={activeDay ? `Day ${activeDay.index} highlighted · ${BELT_BY_ID.get(activeDay.beltId)!.name}` : "Each belt in its own colour; base marked with a ring"}
              bodyClassName="p-2 sm:p-3"
            >
              <RouteMap plan={plan} activeDay={activeDay} beltFilter={beltFilter} />
            </SectionCard>

            <SectionCard
              title="Plan settings"
              icon={Home}
              description="Saved in this browser"
              actions={
                <button type="button" className="btn btn-ghost btn-sm" onClick={reset} title="Restore defaults">
                  <RotateCcw className="h-3.5 w-3.5" /> Reset
                </button>
              }
            >
              <div className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block">
                    <span className="label">Base (home seat)</span>
                    <select className="field" value={settings.homeSeatNo} onChange={(e) => update({ homeSeatNo: Number(e.target.value) })}>
                      {seatsSorted.map((c) => (
                        <option key={c.no} value={c.no}>
                          {c.no} · {c.name} ({c.primary_district})
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block">
                    <span className="label">Start date</span>
                    <input type="date" className="field" value={settings.startDate} onChange={(e) => e.target.value && update({ startDate: e.target.value })} />
                  </label>
                </div>
                <div className="flex flex-wrap items-end gap-x-5 gap-y-3">
                  <div>
                    <span className="label">Seats per day</span>
                    <Segmented
                      label="Seats per day"
                      value={String(settings.seatsPerDay)}
                      onChange={(v) => update({ seatsPerDay: Number(v) })}
                      options={["1", "2", "3", "4"].map((v) => ({ value: v, label: v }))}
                    />
                  </div>
                  <div>
                    <span className="label">Average speed</span>
                    <Segmented
                      label="Average speed"
                      value={String(settings.avgSpeedKmh)}
                      onChange={(v) => update({ avgSpeedKmh: Number(v) })}
                      options={["30", "40", "50"].map((v) => ({ value: v, label: `${v} km/h` }))}
                    />
                  </div>
                </div>
                <div className="flex flex-wrap gap-x-5 gap-y-2 text-[13px] text-fg">
                  <label className="inline-flex items-center gap-2">
                    <input type="checkbox" className="h-4 w-4 accent-[var(--accent)]" checked={settings.restDayOfWeek === 0} onChange={(e) => update({ restDayOfWeek: e.target.checked ? 0 : null })} />
                    Sundays off
                  </label>
                  <label className="inline-flex items-center gap-2">
                    <input type="checkbox" className="h-4 w-4 accent-[var(--accent)]" checked={settings.returnHome} onChange={(e) => update({ returnHome: e.target.checked })} />
                    Return to base at the end
                  </label>
                </div>
                <div>
                  <span className="label">Belt order</span>
                  <ol className="space-y-1">
                    {settings.beltOrder.map((id, i) => {
                      const b = BELT_BY_ID.get(id)!;
                      const s = plan.belts.find((x) => x.belt.id === id);
                      return (
                        <motion.li layout key={id} className="flex items-center gap-2 rounded-lg border border-line bg-surface px-2.5 py-1.5">
                          <span className="w-4 text-[11.5px] font-semibold text-fg-subtle tabular">{i + 1}</span>
                          <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: b.color }} />
                          <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-fg">{b.name}</span>
                          <span className="text-[11.5px] text-fg-muted tabular">{s?.seats ?? 0} seats</span>
                          <button type="button" className="btn-icon h-7 w-7" aria-label={`Move ${b.name} earlier`} disabled={i === 0} onClick={() => moveBelt(id, -1)}>
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button type="button" className="btn-icon h-7 w-7" aria-label={`Move ${b.name} later`} disabled={i === settings.beltOrder.length - 1} onClick={() => moveBelt(id, 1)}>
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                        </motion.li>
                      );
                    })}
                  </ol>
                </div>
              </div>
            </SectionCard>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-7">
            {plan.belts.map((b, i) => {
              const active = beltFilter === b.belt.id;
              const total = Object.values(b.party).reduce((s, n) => s + n, 0);
              return (
                <button
                  key={b.belt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setBeltFilter(active ? "ALL" : b.belt.id)}
                  className={`card relative overflow-hidden p-3.5 text-left transition-colors hover:bg-surface-hover ${active ? "ring-2 ring-[var(--accent)]" : ""}`}
                >
                  <span className="absolute inset-x-0 top-0 h-[3px]" style={{ background: b.belt.color }} />
                  <div className="flex items-center justify-between gap-2">
                    <span className="eyebrow">Belt {i + 1}</span>
                    <span className="text-[11px] text-fg-subtle tabular">{b.days} days</span>
                  </div>
                  <div className="mt-1 text-[15px] font-semibold text-fg">{b.belt.name}</div>
                  <div className="mt-0.5 text-[12px] text-fg-muted tabular">
                    {b.seats} seats · {b.districts} districts · {km(b.km)}
                  </div>
                  {b.start && (
                    <div className="mt-1 text-[11.5px] text-fg-subtle">
                      {fmtDate(b.start, { day: "numeric", month: "short" })} – {fmtDate(b.end!, { day: "numeric", month: "short" })}
                    </div>
                  )}
                  <div className="mt-2.5 flex h-1.5 overflow-hidden rounded-full bg-surface-2" aria-label="Party split of sitting MLAs">
                    {Object.entries(b.party)
                      .sort((x, y) => y[1] - x[1])
                      .map(([p, n]) => (
                        <span key={p} title={`${p}: ${n}`} style={{ width: `${(n / total) * 100}%`, background: getPartyColor(p) }} />
                      ))}
                  </div>
                </button>
              );
            })}
          </div>

          <SectionCard
            title="Day-by-day itinerary"
            icon={CalendarDays}
            description={beltFilter === "ALL" ? `${plan.days.length} field days` : `${days.length} days in ${BELT_BY_ID.get(beltFilter)!.name}`}
            actions={
              beltFilter !== "ALL" && (
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setBeltFilter("ALL")}>
                  Show all belts
                </button>
              )
            }
            bodyClassName="p-0"
          >
            <ul className="divide-y divide-line">
              {days.map((d) => {
                const open = openDay === d.index;
                const belt = BELT_BY_ID.get(d.beltId)!;
                const done = d.stops.filter((s) => scheduled.has(`${s.seat.no}|${d.date}`)).length;
                const districts = Array.from(new Set(d.stops.map((s) => s.seat.primary_district)));
                return (
                  <li key={d.index}>
                    <button
                      type="button"
                      aria-expanded={open}
                      onClick={() => setOpenDay(open ? null : d.index)}
                      className="flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-hover"
                    >
                      <span className="mt-0.5 flex h-9 w-9 shrink-0 flex-col items-center justify-center rounded-lg text-white" style={{ background: belt.color }}>
                        <span className="text-[9px] font-semibold uppercase leading-none opacity-80">Day</span>
                        <span className="text-[13px] font-bold leading-none tabular">{d.index}</span>
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] text-fg-muted">
                          <span className="font-semibold text-fg">{fmtDate(d.date)}</span>
                          <span>· {belt.name}</span>
                          <span className="tabular">· {km(d.km)} · {hrs(d.driveHours)} driving</span>
                          <span>· halt {d.halt}</span>
                        </span>
                        <span className="mt-1 flex flex-wrap gap-1.5">
                          {d.stops.map((s) => (
                            <span key={s.seat.no} className="inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-2 py-0.5 text-[12.5px] text-fg">
                              <span className="h-2 w-2 rounded-full" style={{ background: getPartyColor(s.seat.current_party) }} />
                              <span className="text-fg-subtle tabular">{s.seat.no}</span> {s.seat.name}
                            </span>
                          ))}
                        </span>
                      </span>
                      <span className="flex shrink-0 items-center gap-2">
                        {done === d.stops.length ? (
                          <Badge tone="success" dot>Scheduled</Badge>
                        ) : done > 0 ? (
                          <Badge tone="warning">{done}/{d.stops.length} scheduled</Badge>
                        ) : null}
                        <ChevronDown className={`h-4 w-4 text-fg-subtle transition-transform ${open ? "rotate-180" : ""}`} />
                      </span>
                    </button>
                    <AnimatePresence initial={false}>
                      {open && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                          className="overflow-hidden"
                        >
                          <div className="grid gap-4 bg-surface-2/60 px-4 pb-4 pt-1 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
                            <ol className="space-y-2">
                              {d.stops.map((s, i) => (
                                <li key={s.seat.no} className="well flex gap-3 p-3">
                                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-surface text-[11.5px] font-semibold text-fg tabular ring-1 ring-line">{i + 1}</span>
                                  <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-x-2">
                                      <Link href={`/constituencies/${s.seat.no}`} className="text-[13.5px] font-semibold text-fg hover:text-accent-ink">
                                        {s.seat.no} · {s.seat.name}
                                      </Link>
                                      {s.seat.reserved_for !== "General" && <Badge tone="info">{s.seat.reserved_for}</Badge>}
                                    </div>
                                    <div className="mt-0.5 text-[12px] text-fg-muted">
                                      {s.seat.primary_district} · MLA {s.seat.current_mla} ({s.seat.current_party})
                                      {s.seat.margin_2023 != null && <> · 2023 margin {s.seat.margin_2023.toLocaleString("en-IN")}</>}
                                    </div>
                                  </div>
                                  <span className="shrink-0 text-right text-[11.5px] text-fg-subtle tabular">
                                    {i === 0 && d.index === 1 && s.legKm === 0 ? "start" : `+${Math.round(s.legKm)} km`}
                                  </span>
                                </li>
                              ))}
                            </ol>
                            <div className="space-y-3">
                              <div className="well p-3">
                                <div className="mb-2 flex items-center gap-1.5 text-[12px] font-semibold text-fg">
                                  <Landmark className="h-3.5 w-3.5 text-fg-subtle" /> District administration on this day
                                </div>
                                <ul className="space-y-2">
                                  {districts.map((dn) => {
                                    const a = DISTRICT_ADMIN[dn];
                                    return (
                                      <li key={dn} className="text-[12px] leading-relaxed text-fg-muted">
                                        <span className="font-semibold text-fg">{dn}</span>
                                        <br />
                                        Collector: {a?.collector?.name ?? "not listed"}
                                        {a?.collector?.phone && <span className="tabular"> · {a.collector.phone}</span>}
                                        <br />
                                        {COMMISSIONERATE_DISTRICTS.has(dn) ? "Police Commissioner" : "SP"}: {a?.sp?.name ?? "not listed"}
                                        {a?.sp?.phone && <span className="tabular"> · {a.sp.phone}</span>}
                                      </li>
                                    );
                                  })}
                                </ul>
                                <Link href="/administration?tab=districts" className="mt-2 inline-block text-[12px] font-medium text-accent-ink hover:underline">
                                  Full who&rsquo;s who →
                                </Link>
                              </div>
                              <button
                                type="button"
                                className="btn btn-primary w-full"
                                disabled={busy || scheduling !== null || done === d.stops.length}
                                onClick={() => scheduleDay(d)}
                              >
                                {scheduling === d.index ? <Loader2 className="h-4 w-4 animate-spin" /> : done === d.stops.length ? <Check className="h-4 w-4" /> : <CalendarCheck className="h-4 w-4" />}
                                {done === d.stops.length ? "Added to Ground Visits" : `Add ${d.stops.length - done} visit${d.stops.length - done === 1 ? "" : "s"} to Ground Visits`}
                              </button>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </li>
                );
              })}
            </ul>
          </SectionCard>

          <SectionCard title="How this plan is built" icon={Info} bodyClassName="p-4 text-[12.5px] leading-relaxed text-fg-muted">
            <ul className="list-disc space-y-1.5 pl-4">
              <li>
                <span className="text-fg">Belts</span> are the regional groupings used in MP political coverage. Malwa–Nimar is split in two so the Nimar home belt is its own tour. Each seat goes to the belt of its primary district. This is an editorial grouping, not an official unit.
              </li>
              <li>
                <span className="text-fg">Order inside a belt</span> starts with the nearest-neighbour route from where the previous belt ended, then gets 2-opt improvement. Each belt finishes close to the next one.
              </li>
              <li>
                <span className="text-fg">Distances</span> are straight-line distances between seat centres × {ROAD_FACTOR}, a road-winding factor. They are planning estimates, not navigation. A new belt&rsquo;s first day includes the transfer drive from the last belt.
              </li>
              <li>
                <span className="text-fg">Seat locations</span> are the centres of the assembly boundary polygons. Indore-2 to Indore-5 have no polygon, so they use their dataset points.
              </li>
            </ul>
            {discrepancies.length > 0 && (
              <details className="mt-3 rounded-lg border border-line bg-surface p-3">
                <summary className="flex cursor-pointer items-center gap-1.5 font-medium text-fg">
                  <TriangleAlert className="h-3.5 w-3.5 text-warning" /> {discrepancies.length} seats whose dataset coordinates disagree with their boundary
                </summary>
                <p className="mt-2">
                  The lat/lng values stored for these seats sit more than 30 km from their own boundary. Most were geocoded to a place with the same name elsewhere. The routing ignores them. The stored values are left unchanged so the source can be corrected.
                </p>
                <ul className="mt-2 grid gap-x-4 gap-y-0.5 sm:grid-cols-2 lg:grid-cols-3">
                  {discrepancies.map((x) => (
                    <li key={x.seat.no} className="tabular">
                      {x.seat.no} {x.seat.name} ({x.seat.primary_district}): {Math.round(x.offsetKm)} km off
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </SectionCard>
        </>
      )}
    </div>
  );
}

function RouteMap({ plan, activeDay, beltFilter }: { plan: NonNullable<ReturnType<typeof buildPlan>>; activeDay: PlanDay | null; beltFilter: string }) {
  const segments = useMemo(() => {
    const out: Array<{ beltId: string; d: string }> = [];
    let prev = projectLatLng(...latLng(plan.home));
    for (const b of plan.belts) {
      const pts = plan.days.filter((d) => d.beltId === b.belt.id).flatMap((d) => d.stops.map((s) => projectLatLng(...latLng(s.seat))));
      if (!pts.length) continue;
      const all = [prev, ...pts];
      out.push({ beltId: b.belt.id, d: all.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ") });
      prev = pts[pts.length - 1];
    }
    return out;
  }, [plan]);

  const home = projectLatLng(...latLng(plan.home));
  const activeNos = new Set(activeDay?.stops.map((s) => s.seat.no) ?? []);

  return (
    <svg viewBox={GEO_BUNDLE.viewBox} className="h-auto w-full" role="img" aria-label={`Route map of ${plan.days.length} field days across ${plan.belts.length} belts`}>
      <g>
        {GEO_BUNDLE.districts.map((dd) => (
          <path key={dd.name} d={dd.d} fill="var(--map-land, var(--surface-2))" stroke="var(--map-district)" strokeWidth={0.6} />
        ))}
      </g>
      {segments.map((s, i) => {
        const b = BELT_BY_ID.get(s.beltId)!;
        const dim = beltFilter !== "ALL" && beltFilter !== s.beltId;
        return (
          <motion.path
            key={`${s.beltId}-${plan.home.no}-${plan.days.length}`}
            d={s.d}
            fill="none"
            stroke={b.color}
            strokeWidth={1.6}
            strokeLinejoin="round"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1, opacity: dim ? 0.15 : 0.9 }}
            transition={{ pathLength: { duration: 0.9, delay: i * 0.25, ease: "easeInOut" }, opacity: { duration: 0.2 } }}
          />
        );
      })}
      {plan.days.flatMap((d) =>
        d.stops.map((s) => {
          const p = projectLatLng(...latLng(s.seat));
          const active = activeNos.has(s.seat.no);
          const dim = beltFilter !== "ALL" && beltFilter !== d.beltId;
          return (
            <circle
              key={s.seat.no}
              cx={p.x}
              cy={p.y}
              r={active ? 5 : 2.4}
              fill={BELT_BY_ID.get(d.beltId)!.color}
              stroke={active ? "var(--fg)" : "var(--surface)"}
              strokeWidth={active ? 1.5 : 0.6}
              opacity={dim ? 0.2 : 1}
            >
              <title>{`Day ${d.index} · ${s.seat.no} ${s.seat.name}`}</title>
            </circle>
          );
        })
      )}
      {activeDay &&
        activeDay.stops.map((s, i) => {
          const p = projectLatLng(...latLng(s.seat));
          return (
            <text key={s.seat.no} x={p.x + 7} y={p.y + 3.5} fontSize={10} fontWeight={700} fill="var(--fg)" paintOrder="stroke" stroke="var(--surface)" strokeWidth={3}>
              {i + 1}. {s.seat.name}
            </text>
          );
        })}
      <circle cx={home.x} cy={home.y} r={9} fill="none" stroke="var(--accent)" strokeWidth={2} />
      <circle cx={home.x} cy={home.y} r={3.5} fill="var(--accent)" />
      <text x={home.x + 12} y={home.y + 4} fontSize={11} fontWeight={700} fill="var(--fg)" paintOrder="stroke" stroke="var(--surface)" strokeWidth={3}>
        Base · {plan.home.name}
      </text>
    </svg>
  );
}

function latLng(c: { no: number; lat: number; lng: number }): [number, number] {
  const p = routingPoint(c);
  return [p.lat, p.lng];
}
