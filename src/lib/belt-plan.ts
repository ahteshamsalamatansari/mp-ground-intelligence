import mapPaths from "@/data/mp-map-paths.json";
import type { Constituency } from "@/types/mp-intel";

const PROJ = (mapPaths as { projection: { minLon: number; maxLat: number; cosLat: number; scale: number; offsetX: number; offsetY: number } }).projection;
const POLY_CENTRE = new Map(
  (mapPaths as { assemblies: Array<{ ac_no: number; cx: number; cy: number }> }).assemblies.map((a) => [
    a.ac_no,
    { lng: PROJ.minLon + (a.cx - PROJ.offsetX) / (PROJ.cosLat * PROJ.scale), lat: PROJ.maxLat - (a.cy - PROJ.offsetY) / PROJ.scale },
  ])
);

/**
 * Routing uses the centre of each seat's boundary polygon. Some lat/lng values in
 * the seat dataset point to a same-named place elsewhere (e.g. Manpur near Indore
 * for Manpur, Umaria). Seats without a polygon (Indore-2 to 5) keep dataset points.
 */
export function routingPoint(c: Pick<Constituency, "no" | "lat" | "lng">) {
  return POLY_CENTRE.get(c.no) ?? { lat: c.lat, lng: c.lng };
}

export interface CoordDiscrepancy {
  seat: Constituency;
  offsetKm: number;
}

export function findCoordDiscrepancies(constituencies: Constituency[], thresholdKm = 30): CoordDiscrepancy[] {
  const out: CoordDiscrepancy[] = [];
  for (const c of constituencies) {
    const p = POLY_CENTRE.get(c.no);
    if (!p) continue;
    const km = haversineKm(c, p);
    if (km > thresholdKm) out.push({ seat: c, offsetKm: km });
  }
  return out.sort((a, b) => b.offsetKm - a.offsetKm);
}

/**
 * Regional belts of Madhya Pradesh as used in political reporting. Malwa-Nimar
 * is split into Nimar and Malwa so the home belt (Nimar) is a tour of its own.
 * This is an editorial grouping by primary district, not an official unit.
 */
export interface BeltDef {
  id: string;
  name: string;
  color: string;
  districts: string[];
}

export const BELTS: BeltDef[] = [
  { id: "nimar", name: "Nimar", color: "#FB923C", districts: ["Burhanpur", "Khandwa (East Nimar)", "Khargone (West Nimar)", "Barwani"] },
  { id: "malwa", name: "Malwa", color: "#F43F5E", districts: ["Indore", "Dhar", "Jhabua", "Alirajpur", "Ujjain", "Ratlam", "Mandsaur", "Neemuch", "Dewas", "Shajapur", "Agar-Malwa"] },
  { id: "central", name: "Bhopal–Narmadapuram", color: "#8B5CF6", districts: ["Bhopal", "Sehore", "Raisen", "Vidisha", "Rajgarh", "Narmadapuram", "Harda", "Betul"] },
  { id: "gwalior", name: "Gwalior–Chambal", color: "#0EA5E9", districts: ["Gwalior", "Shivpuri", "Guna", "Ashoknagar", "Datia", "Morena", "Bhind", "Sheopur"] },
  { id: "bundelkhand", name: "Bundelkhand", color: "#EAB308", districts: ["Sagar", "Damoh", "Chhatarpur", "Tikamgarh", "Panna", "Niwari"] },
  { id: "vindhya", name: "Vindhya", color: "#14B8A6", districts: ["Rewa", "Satna", "Sidhi", "Singrauli", "Mauganj", "Maihar", "Shahdol", "Anuppur", "Umaria"] },
  { id: "mahakoshal", name: "Mahakoshal", color: "#22C55E", districts: ["Jabalpur", "Katni", "Narsimhapur", "Chhindwara", "Pandhurna", "Seoni", "Balaghat", "Mandla", "Dindori"] },
];

export const DEFAULT_BELT_ORDER = BELTS.map((b) => b.id);
export const BELT_BY_ID = new Map(BELTS.map((b) => [b.id, b]));
const BELT_OF_DISTRICT = new Map(BELTS.flatMap((b) => b.districts.map((d) => [d, b.id] as const)));

export function beltOfSeat(c: Pick<Constituency, "primary_district">) {
  return BELT_OF_DISTRICT.get(c.primary_district) ?? null;
}

/** Straight-line distances are scaled to approximate road distance. */
export const ROAD_FACTOR = 1.3;

export function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const s = Math.sin(dLat / 2) ** 2 + Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

export const roadKm = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) => haversineKm(a, b) * ROAD_FACTOR;

type Pt = { lat: number; lng: number };

/** Nearest-neighbour walk from `from`, refined with 2-opt; the final stop may be pinned. */
function orderStops<T extends Pt>(stops: T[], from: Pt, endNear: Pt | null): T[] {
  if (stops.length <= 1) return stops.slice();
  const rest = stops.slice();
  let end: T | null = null;
  if (endNear && stops.length > 2) {
    let bi = 0;
    for (let i = 1; i < rest.length; i++) if (roadKm(rest[i], endNear) < roadKm(rest[bi], endNear)) bi = i;
    end = rest.splice(bi, 1)[0];
  }
  const route: T[] = [];
  let cur: Pt = from;
  while (rest.length) {
    let bi = 0;
    for (let i = 1; i < rest.length; i++) if (roadKm(cur, rest[i]) < roadKm(cur, rest[bi])) bi = i;
    cur = rest.splice(bi, 1)[0];
    route.push(cur as T);
  }
  if (end) route.push(end);

  // 2-opt on an open path: reversing route[i..k] swaps edges (prev,i)+(k,next) for (prev,k)+(i,next).
  const fixedEnd = end ? 1 : 0;
  const n = route.length;
  let improved = true;
  let guard = 0;
  while (improved && guard++ < 80) {
    improved = false;
    for (let i = 0; i < n - 1 - fixedEnd; i++) {
      const prev: Pt = i === 0 ? from : route[i - 1];
      for (let k = i + 1; k < n - fixedEnd; k++) {
        const next = k + 1 < n ? route[k + 1] : null;
        const before = roadKm(prev, route[i]) + (next ? roadKm(route[k], next) : 0);
        const after = roadKm(prev, route[k]) + (next ? roadKm(route[i], next) : 0);
        if (after + 0.01 < before) {
          const seg = route.slice(i, k + 1).reverse();
          route.splice(i, seg.length, ...seg);
          improved = true;
        }
      }
    }
  }
  return route;
}

export interface PlanStop {
  seat: Constituency;
  beltId: string;
  legKm: number;
}

export interface PlanDay {
  index: number;
  date: string;
  beltId: string;
  stops: PlanStop[];
  km: number;
  driveHours: number;
  halt: string;
}

export interface BeltSummary {
  belt: BeltDef;
  seats: number;
  districts: number;
  km: number;
  days: number;
  start: string | null;
  end: string | null;
  party: Record<string, number>;
}

export interface PlanOptions {
  homeSeatNo: number;
  beltOrder: string[];
  seatsPerDay: number;
  startDate: string;
  restDayOfWeek: number | null;
  returnHome: boolean;
  avgSpeedKmh: number;
}

export interface Plan {
  home: Constituency;
  days: PlanDay[];
  belts: BeltSummary[];
  totalKm: number;
  returnKm: number;
  unassigned: Constituency[];
  endDate: string | null;
}

function addDays(iso: string, n: number) {
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() + n);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function centroid(seats: Pt[]): Pt {
  const lat = seats.reduce((s, c) => s + c.lat, 0) / seats.length;
  const lng = seats.reduce((s, c) => s + c.lng, 0) / seats.length;
  return { lat, lng };
}

export function buildPlan(source: Constituency[], opts: PlanOptions): Plan | null {
  const constituencies = source.map((c) => ({ ...c, ...routingPoint(c) }));
  const home = constituencies.find((c) => c.no === opts.homeSeatNo);
  if (!home) return null;

  const byBelt = new Map<string, Constituency[]>();
  const unassigned: Constituency[] = [];
  for (const c of constituencies) {
    const b = beltOfSeat(c);
    if (!b) unassigned.push(c);
    else byBelt.set(b, [...(byBelt.get(b) ?? []), c]);
  }

  const order = opts.beltOrder.filter((id) => byBelt.has(id));
  const routeStops: PlanStop[] = [];
  let cursor: Pt = home;
  order.forEach((id, i) => {
    const seats = byBelt.get(id)!;
    const nextId = order[i + 1];
    const endNear = nextId ? centroid(byBelt.get(nextId)!) : opts.returnHome ? home : null;
    // The home seat is always the first stop of its own belt.
    let ordered: Constituency[];
    if (seats.some((s) => s.no === home.no)) {
      ordered = [home, ...orderStops(seats.filter((s) => s.no !== home.no), home, endNear)];
    } else {
      ordered = orderStops(seats, cursor, endNear);
    }
    let prev: Pt = cursor;
    for (const s of ordered) {
      routeStops.push({ seat: s, beltId: id, legKm: s.no === home.no && prev === home ? 0 : roadKm(prev, s) });
      prev = s;
    }
    cursor = prev;
  });

  const days: PlanDay[] = [];
  let date = opts.startDate;
  const nextWorkingDate = (d: string) => {
    let x = d;
    while (opts.restDayOfWeek != null && new Date(`${x}T00:00:00`).getDay() === opts.restDayOfWeek) x = addDays(x, 1);
    return x;
  };
  const per = Math.max(1, Math.min(6, Math.round(opts.seatsPerDay)));
  let i = 0;
  while (i < routeStops.length) {
    const beltId = routeStops[i].beltId;
    const chunk: PlanStop[] = [];
    while (i < routeStops.length && chunk.length < per && routeStops[i].beltId === beltId) chunk.push(routeStops[i++]);
    date = nextWorkingDate(date);
    const km = chunk.reduce((s, x) => s + x.legKm, 0);
    const last = chunk[chunk.length - 1].seat;
    days.push({
      index: days.length + 1,
      date,
      beltId,
      stops: chunk,
      km,
      driveHours: km / opts.avgSpeedKmh,
      halt: last.primary_district.replace(/ \(.*\)$/, ""),
    });
    date = addDays(date, 1);
  }

  const returnKm = opts.returnHome && routeStops.length ? roadKm(routeStops[routeStops.length - 1].seat, home) : 0;

  const belts: BeltSummary[] = order.map((id) => {
    const bd = days.filter((d) => d.beltId === id);
    const seats = byBelt.get(id)!;
    const party: Record<string, number> = {};
    for (const s of seats) party[s.current_party] = (party[s.current_party] ?? 0) + 1;
    return {
      belt: BELT_BY_ID.get(id)!,
      seats: seats.length,
      districts: new Set(seats.map((s) => s.primary_district)).size,
      km: bd.reduce((s, d) => s + d.km, 0),
      days: bd.length,
      start: bd[0]?.date ?? null,
      end: bd[bd.length - 1]?.date ?? null,
      party,
    };
  });

  return {
    home,
    days,
    belts,
    totalKm: days.reduce((s, d) => s + d.km, 0) + returnKm,
    returnKm,
    unassigned,
    endDate: days[days.length - 1]?.date ?? null,
  };
}
