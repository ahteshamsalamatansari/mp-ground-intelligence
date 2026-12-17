"use client";

import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";
import { Minus, Plus, RotateCcw } from "lucide-react";
import mapPaths from "@/data/mp-map-paths.json";
import { Segmented } from "@/components/ui/primitives";
import { getPartyColor, geoToLgdDistrict, RESERVATION_COLOR } from "@/lib/constituency-utils";
import type { Constituency } from "@/types/mp-intel";

interface MapBundle {
  viewBox: string;
  projection: {
    minLon: number;
    maxLon: number;
    minLat: number;
    maxLat: number;
    cosLat: number;
    scale: number;
    offsetX: number;
    offsetY: number;
  };
  districts: Array<{ name: string; d: string }>;
  assemblies: Array<{ ac_no: number; ac_name: string; d: string; cx: number; cy: number }>;
}

export const GEO_BUNDLE = mapPaths as MapBundle;
const BASE_W = 800;
const BASE_H = 560;

export function projectLatLng(lat: number, lng: number) {
  const { minLon, maxLat, cosLat, scale, offsetX, offsetY } = GEO_BUNDLE.projection;
  return { x: offsetX + (lng - minLon) * cosLat * scale, y: offsetY + (maxLat - lat) * scale };
}

export type MapLayerMode = "party" | "reservation" | "ops";

interface MPGeoMapProps {
  constituencies: Constituency[];
  selectedParty?: string;
  selectedReservation?: string;
  selectedDivision?: string;
  selectedDistrict?: string;
  inspectedSeat: Constituency | null;
  activeOpsSeats?: Set<number>;
  onSelectSeat: (seat: Constituency) => void;
  heightClass?: string;
  defaultLayer?: MapLayerMode;
  showLayerControl?: boolean;
}

const EMPTY_SET = new Set<number>();

export function MPGeoMap({
  constituencies,
  selectedParty = "ALL",
  selectedReservation = "ALL",
  selectedDivision = "ALL",
  selectedDistrict = "ALL",
  inspectedSeat,
  activeOpsSeats = EMPTY_SET,
  onSelectSeat,
  heightClass = "h-[340px] sm:h-[440px]",
  defaultLayer = "party",
  showLayerControl = true,
}: MPGeoMapProps) {
  const [layerMode, setLayerMode] = useState<MapLayerMode>(defaultLayer);
  const [hoveredSeat, setHoveredSeat] = useState<Constituency | null>(null);
  const [zoom, setZoom] = useState(1);

  const byNo = useMemo(() => new Map(constituencies.map((c) => [c.no, c])), [constituencies]);

  // Seats without their own polygon (Indore-2 to Indore-5) render as point markers.
  const extraCitySeats = useMemo(() => {
    const polyNos = new Set(GEO_BUNDLE.assemblies.map((a) => a.ac_no));
    return constituencies.filter((c) => !polyNos.has(c.no));
  }, [constituencies]);

  const counts = useMemo(() => {
    const party: Record<string, number> = {};
    const res: Record<string, number> = {};
    for (const c of constituencies) {
      party[c.current_party] = (party[c.current_party] ?? 0) + 1;
      res[c.reserved_for] = (res[c.reserved_for] ?? 0) + 1;
    }
    return { party, res };
  }, [constituencies]);

  const matchesFilter = (c: Constituency | undefined) => {
    if (!c) return true;
    if (selectedParty !== "ALL" && c.current_party !== selectedParty) return false;
    if (selectedReservation !== "ALL" && c.reserved_for !== selectedReservation) return false;
    if (selectedDivision !== "ALL" && (c.division || "Unassigned") !== selectedDivision) return false;
    if (selectedDistrict !== "ALL" && !c.districts.includes(selectedDistrict)) return false;
    return true;
  };

  const fillFor = (c: Constituency | undefined) => {
    if (!c) return "var(--map-land)";
    if (layerMode === "party") return getPartyColor(c.current_party);
    if (layerMode === "reservation") return RESERVATION_COLOR[c.reserved_for] ?? "var(--res-gen)";
    return activeOpsSeats.has(c.no) ? "var(--accent)" : "var(--map-muted)";
  };

  const inspectedPos = inspectedSeat ? projectLatLng(inspectedSeat.lat, inspectedSeat.lng) : null;

  const viewBox = useMemo(() => {
    if (zoom === 1) return GEO_BUNDLE.viewBox;
    const vw = BASE_W / zoom;
    const vh = BASE_H / zoom;
    const center = inspectedPos ?? { x: BASE_W / 2, y: BASE_H / 2 };
    const vx = Math.max(0, Math.min(BASE_W - vw, center.x - vw / 2));
    const vy = Math.max(0, Math.min(BASE_H - vh, center.y - vh / 2));
    return `${vx.toFixed(1)} ${vy.toFixed(1)} ${vw.toFixed(1)} ${vh.toFixed(1)}`;
  }, [zoom, inspectedPos]);

  const legend =
    layerMode === "party"
      ? [
          { label: "BJP", color: "var(--party-bjp)", n: counts.party.BJP ?? 0 },
          { label: "INC", color: "var(--party-inc)", n: counts.party.INC ?? 0 },
          { label: "BAP", color: "var(--party-bap)", n: counts.party.BAP ?? 0 },
        ]
      : layerMode === "reservation"
        ? [
            { label: "General", color: "var(--res-gen)", n: counts.res.General ?? 0 },
            { label: "SC", color: "var(--res-sc)", n: counts.res.SC ?? 0 },
            { label: "ST", color: "var(--res-st)", n: counts.res.ST ?? 0 },
          ]
        : [
            { label: "Seats with ground activity", color: "var(--accent)", n: activeOpsSeats.size },
            { label: "No activity yet", color: "var(--map-muted)", n: constituencies.length - activeOpsSeats.size },
          ];

  return (
    <div className="flex flex-col gap-3">
      {showLayerControl && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Segmented
            label="Map layer"
            size="sm"
            value={layerMode}
            onChange={setLayerMode}
            options={[
              { value: "party", label: "Sitting party" },
              { value: "reservation", label: "Reservation" },
              { value: "ops", label: "Ground activity" },
            ]}
          />
          <ul className="flex flex-wrap items-center gap-3 text-[12px] text-fg-muted" aria-label="Map legend">
            {legend.map((l) => (
              <li key={l.label} className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm" style={{ background: l.color }} />
                {l.label} <span className="text-fg-subtle tabular">{l.n}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className={`relative overflow-hidden rounded-lg border border-line bg-[var(--map-bg)] ${heightClass}`}>
        <div className="absolute right-2.5 top-2.5 z-20 flex flex-col overflow-hidden rounded-lg border border-line bg-surface shadow-card">
          <button type="button" onClick={() => setZoom((z) => Math.min(3.4, +(z + 0.6).toFixed(1)))} className="p-1.5 text-fg-muted hover:bg-surface-2 hover:text-fg" aria-label="Zoom in">
            <Plus className="h-3.5 w-3.5" />
          </button>
          <button type="button" onClick={() => setZoom((z) => Math.max(1, +(z - 0.6).toFixed(1)))} className="border-t border-line p-1.5 text-fg-muted hover:bg-surface-2 hover:text-fg" aria-label="Zoom out">
            <Minus className="h-3.5 w-3.5" />
          </button>
          <button type="button" onClick={() => setZoom(1)} className="border-t border-line p-1.5 text-fg-muted hover:bg-surface-2 hover:text-fg" aria-label="Reset zoom">
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>

        <svg viewBox={viewBox} className="h-full w-full select-none" role="img" aria-label="Map of Madhya Pradesh assembly constituencies" style={{ transition: "all 300ms" }}>
          <g>
            {GEO_BUNDLE.assemblies.map((poly) => {
              const seat = byNo.get(poly.ac_no);
              const matched = matchesFilter(seat);
              const isSelected = inspectedSeat?.no === poly.ac_no;
              const isHovered = hoveredSeat?.no === poly.ac_no;
              const dimOps = layerMode === "ops" && !activeOpsSeats.has(poly.ac_no);
              return (
                <path
                  key={poly.ac_no}
                  d={poly.d}
                  style={{
                    fill: fillFor(seat),
                    fillOpacity: isSelected ? 1 : isHovered ? 0.9 : matched ? (dimOps ? 0.7 : 0.62) : 0.12,
                    stroke: "var(--map-stroke)",
                    strokeWidth: 0.6 / zoom,
                    transition: "fill-opacity 150ms ease, fill 200ms ease",
                    cursor: "pointer",
                  }}
                  onMouseEnter={() => seat && setHoveredSeat(seat)}
                  onMouseLeave={() => setHoveredSeat(null)}
                  onClick={() => seat && onSelectSeat(seat)}
                >
                  <title>{seat ? `AC ${seat.no} ${seat.name}` : poly.ac_name}</title>
                </path>
              );
            })}
          </g>

          <g pointerEvents="none">
            {GEO_BUNDLE.districts.map((dist) => {
              const highlighted = selectedDistrict !== "ALL" && geoToLgdDistrict(dist.name) === selectedDistrict;
              return (
                <path
                  key={dist.name}
                  d={dist.d}
                  style={{
                    fill: "none",
                    stroke: highlighted ? "var(--accent)" : "var(--map-district)",
                    strokeOpacity: highlighted ? 1 : 0.38,
                    strokeWidth: (highlighted ? 2.2 : 0.8) / zoom,
                  }}
                />
              );
            })}
          </g>

          {/* Selected constituency outline */}
          {inspectedSeat &&
            GEO_BUNDLE.assemblies
              .filter((a) => a.ac_no === inspectedSeat.no)
              .map((a) => (
                <motion.path
                  key={`sel-${a.ac_no}`}
                  d={a.d}
                  pointerEvents="none"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.2 }}
                  style={{ fill: "none", stroke: "var(--fg)", strokeWidth: 2 / zoom, strokeLinejoin: "round" }}
                />
              ))}

          <g>
            {extraCitySeats.map((c) => {
              const { x, y } = projectLatLng(c.lat, c.lng);
              const isSelected = inspectedSeat?.no === c.no;
              return (
                <circle
                  key={c.no}
                  cx={x}
                  cy={y}
                  r={(isSelected ? 5 : 3.4) / zoom}
                  style={{
                    fill: fillFor(c),
                    stroke: isSelected ? "var(--fg)" : "var(--map-stroke)",
                    strokeWidth: (isSelected ? 1.6 : 0.8) / zoom,
                    cursor: "pointer",
                    opacity: matchesFilter(c) ? 1 : 0.25,
                  }}
                  onMouseEnter={() => setHoveredSeat(c)}
                  onMouseLeave={() => setHoveredSeat(null)}
                  onClick={() => onSelectSeat(c)}
                >
                  <title>{`AC ${c.no} ${c.name} (no boundary polygon)`}</title>
                </circle>
              );
            })}
          </g>

          {inspectedPos && (
            <g pointerEvents="none">
              <motion.circle
                key={`ring-${inspectedSeat?.no}`}
                cx={inspectedPos.x}
                cy={inspectedPos.y}
                initial={{ r: 2 / zoom, opacity: 0 }}
                animate={{ r: 9 / zoom, opacity: 1 }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                style={{ fill: "none", stroke: "var(--accent)", strokeWidth: 2 / zoom }}
              />
              <circle cx={inspectedPos.x} cy={inspectedPos.y} r={3 / zoom} style={{ fill: "var(--accent)", stroke: "var(--surface)", strokeWidth: 1.2 / zoom }} />
            </g>
          )}
        </svg>

        <AnimatePresence>
          {hoveredSeat && (
            <motion.div
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 2 }}
              transition={{ duration: 0.12 }}
              className="pointer-events-none absolute bottom-2.5 left-2.5 z-20 max-w-[85%] rounded-lg border border-line bg-surface px-3 py-2 shadow-pop"
            >
              <div className="flex items-center gap-2 text-[13px] font-semibold text-fg">
                <span className="text-fg-subtle tabular">AC {hoveredSeat.no}</span>
                {hoveredSeat.name}
                <span className="badge">{hoveredSeat.reserved_for}</span>
              </div>
              <div className="mt-0.5 text-[12px] text-fg-muted">
                {hoveredSeat.primary_district} · {hoveredSeat.current_mla}{" "}
                <span style={{ color: getPartyColor(hoveredSeat.current_party) }} className="font-semibold">
                  {hoveredSeat.current_party}
                </span>
                {hoveredSeat.margin_2023 != null && ` · margin ${hoveredSeat.margin_2023.toLocaleString("en-IN")}`}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

/** District-level map (52 boundary polygons, LGD names resolved). */
export function MPDistrictMap({
  selected,
  onSelect,
  valueByDistrict,
  heightClass = "h-[320px] sm:h-[420px]",
}: {
  selected: string | null;
  onSelect: (lgdName: string) => void;
  valueByDistrict?: Map<string, number>;
  heightClass?: string;
}) {
  const [hovered, setHovered] = useState<string | null>(null);
  const max = valueByDistrict ? Math.max(1, ...valueByDistrict.values()) : 1;
  return (
    <div className={`relative overflow-hidden rounded-lg border border-line bg-[var(--map-bg)] ${heightClass}`}>
      <svg viewBox={GEO_BUNDLE.viewBox} className="h-full w-full" role="img" aria-label="Map of Madhya Pradesh districts">
        {GEO_BUNDLE.districts.map((dist) => {
          const lgd = geoToLgdDistrict(dist.name);
          const isSel = selected === lgd;
          const isHov = hovered === lgd;
          const v = valueByDistrict?.get(lgd) ?? 0;
          const intensity = valueByDistrict ? 0.12 + (v / max) * 0.7 : 0;
          return (
            <path
              key={dist.name}
              d={dist.d}
              onMouseEnter={() => setHovered(lgd)}
              onMouseLeave={() => setHovered(null)}
              onClick={() => onSelect(lgd)}
              style={{
                fill: isSel ? "var(--accent)" : valueByDistrict && v > 0 ? "var(--accent)" : "var(--map-land)",
                fillOpacity: isSel ? 0.9 : isHov ? Math.max(intensity, 0.35) + 0.15 : valueByDistrict && v > 0 ? intensity : 1,
                stroke: isSel ? "var(--fg)" : "var(--map-district)",
                strokeOpacity: isSel ? 1 : 0.45,
                strokeWidth: isSel ? 1.8 : 0.8,
                cursor: "pointer",
                transition: "fill-opacity 150ms ease",
              }}
            >
              <title>{lgd}</title>
            </path>
          );
        })}
      </svg>
      <AnimatePresence>
        {hovered && (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.12 }}
            className="pointer-events-none absolute bottom-2.5 left-2.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-[12.5px] font-semibold text-fg shadow-pop"
          >
            {hovered}
            {valueByDistrict && <span className="ml-2 font-normal text-fg-muted tabular">{valueByDistrict.get(hovered) ?? 0} ops items</span>}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Mini locator for constituency dossier pages. */
export function MPMiniSeatMap({ seat }: { seat: Constituency }) {
  const pos = projectLatLng(seat.lat, seat.lng);
  const poly = GEO_BUNDLE.assemblies.find((a) => a.ac_no === seat.no);
  return (
    <div className="well relative overflow-hidden p-2">
      <div className="mb-1 flex items-center justify-between px-1 text-[11px] font-medium text-fg-muted">
        <span>Location in Madhya Pradesh</span>
        <span className="tabular">AC {seat.no}</span>
      </div>
      <svg viewBox={GEO_BUNDLE.viewBox} className="h-36 w-full" role="img" aria-label={`Location of ${seat.name} in Madhya Pradesh`}>
        {GEO_BUNDLE.districts.map((dist) => (
          <path key={dist.name} d={dist.d} style={{ fill: "var(--map-land)", stroke: "var(--map-district)", strokeOpacity: 0.35, strokeWidth: 0.8 }} />
        ))}
        {poly && <path d={poly.d} style={{ fill: getPartyColor(seat.current_party), stroke: "var(--fg)", strokeWidth: 1.4 }} />}
        <circle cx={pos.x} cy={pos.y} r={10} style={{ fill: "none", stroke: "var(--accent)", strokeWidth: 2 }} />
        <circle cx={pos.x} cy={pos.y} r={4} style={{ fill: "var(--accent)", stroke: "var(--surface)", strokeWidth: 1.5 }} />
      </svg>
    </div>
  );
}
