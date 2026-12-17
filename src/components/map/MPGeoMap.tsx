"use client";

import { motion, AnimatePresence } from "motion/react";
import { useMemo, useState } from "react";
import { Maximize2, Minimize2, Radar, ZoomIn, ZoomOut, RotateCcw } from "lucide-react";
import mapPaths from "@/data/mp-map-paths.json";
import { getPartyColor } from "@/lib/constituency-utils";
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
  assemblies: Array<{
    ac_no: number;
    ac_name: string;
    d: string;
    cx: number;
    cy: number;
  }>;
}

const GEO_BUNDLE = mapPaths as MapBundle;

export function projectLatLng(lat: number, lng: number) {
  const { minLon, maxLat, cosLat, scale, offsetX, offsetY } =
    GEO_BUNDLE.projection;
  const x = offsetX + (lng - minLon) * cosLat * scale;
  const y = offsetY + (maxLat - lat) * scale;
  return { x, y };
}

type MapLayerMode = "party" | "reservation" | "ops";

interface MPGeoMapProps {
  constituencies: Constituency[];
  selectedParty: string;
  selectedReservation: string;
  selectedDivision: string;
  inspectedSeat: Constituency | null;
  activeOpsSeats?: Set<number>;
  onSelectSeat: (seat: Constituency) => void;
}

const RESERVATION_COLOR: Record<string, string> = {
  General: "#64748b",
  SC: "#eab308",
  ST: "#22c55e",
};

export function MPGeoMap({
  constituencies,
  selectedParty,
  selectedReservation,
  selectedDivision,
  inspectedSeat,
  activeOpsSeats = new Set<number>(),
  onSelectSeat,
}: MPGeoMapProps) {
  const [layerMode, setLayerMode] = useState<MapLayerMode>("party");
  const [hoveredSeat, setHoveredSeat] = useState<Constituency | null>(null);
  const [zoom, setZoom] = useState(1);
  const [showRadar, setShowRadar] = useState(true);
  const [expanded, setExpanded] = useState(false);

  const byNo = useMemo(
    () => new Map(constituencies.map((c) => [c.no, c])),
    [constituencies]
  );

  // Seats without individual polygon (Indore 205-208) rendered as interactive coordinate nodes
  const extraCitySeats = useMemo(() => {
    const polyNos = new Set(GEO_BUNDLE.assemblies.map((a) => a.ac_no));
    return constituencies.filter((c) => !polyNos.has(c.no));
  }, [constituencies]);

  const matchesFilter = (c: Constituency | undefined) => {
    if (!c) return true;
    if (selectedParty !== "ALL" && c.current_party !== selectedParty)
      return false;
    if (
      selectedReservation !== "ALL" &&
      c.reserved_for !== selectedReservation
    )
      return false;
    if (
      selectedDivision !== "ALL" &&
      (c.division || "Unassigned") !== selectedDivision
    )
      return false;
    return true;
  };

  const getPolygonFill = (c: Constituency | undefined) => {
    if (!c) return "#1f1f1f";
    if (layerMode === "party") return getPartyColor(c.current_party);
    if (layerMode === "reservation")
      return RESERVATION_COLOR[c.reserved_for] ?? "#64748b";
    return activeOpsSeats.has(c.no) ? "#ff8800" : "#27272a";
  };

  const inspectedPos = inspectedSeat
    ? projectLatLng(inspectedSeat.lat, inspectedSeat.lng)
    : null;

  // Dynamic viewBox centered on inspected seat when zoomed in
  const activeViewBox = useMemo(() => {
    if (zoom === 1) return GEO_BUNDLE.viewBox;
    const baseW = 800;
    const baseH = 560;
    const vw = baseW / zoom;
    const vh = baseH / zoom;
    const center = inspectedPos ?? { x: baseW / 2, y: baseH / 2 };
    const vx = Math.max(0, Math.min(baseW - vw, center.x - vw / 2));
    const vy = Math.max(0, Math.min(baseH - vh, center.y - vh / 2));
    return `${vx.toFixed(1)} ${vy.toFixed(1)} ${vw.toFixed(1)} ${vh.toFixed(1)}`;
  }, [zoom, inspectedPos]);

  return (
    <div className="flex flex-col gap-3">
      {/* Map Header Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#242424]">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-display text-base font-bold text-white">
              Madhya Pradesh Tactical GeoJSON Map
            </h2>
            <span className="font-mono-tech text-[10px] px-1.5 py-0.5 rounded bg-[#ff8800]/15 text-[#ff8800]">
              226 POLYGONS + 230 NODES
            </span>
          </div>
          <p className="font-mono-tech text-[11px] text-[#8a8a8a]">
            Real state, 52-district &amp; Vidhan Sabha constituency boundaries ·
            Click any region to inspect
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 font-mono-tech text-[10px]">
          {(
            [
              { id: "party", label: "Mandate" },
              { id: "reservation", label: "SC/ST/GEN" },
              { id: "ops", label: "Ground Ops" },
            ] as const
          ).map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => setLayerMode(mode.id)}
              className={`px-2 py-1 rounded border transition-colors ${
                layerMode === mode.id
                  ? "border-[#ff8800] bg-[#ff8800]/15 text-[#ff8800]"
                  : "border-[#242424] bg-[#0a0a0a] text-[#8a8a8a] hover:text-white"
              }`}
            >
              {mode.label}
            </button>
          ))}

          <button
            type="button"
            onClick={() => setShowRadar((r) => !r)}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded border transition-colors ${
              showRadar
                ? "border-[#22c55e]/50 bg-[#22c55e]/10 text-[#22c55e]"
                : "border-[#242424] bg-[#0a0a0a] text-[#8a8a8a]"
            }`}
            title="Toggle radar sweep"
          >
            <Radar className="h-3 w-3" />
            Sweep
          </button>
        </div>
      </div>

      {/* SVG Canvas */}
      <div
        className={`relative rounded-md border border-[#242424] bg-[#070707] overflow-hidden transition-all ${
          expanded ? "h-[520px]" : "h-[340px] sm:h-[390px]"
        }`}
      >
        {/* Radar Sweep Overlay */}
        {showRadar && (
          <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-transparent via-[#ff8800]/10 to-transparent animate-radar-sweep z-10" />
        )}

        {/* Zoom Toolbar */}
        <div className="absolute top-2.5 right-2.5 z-20 flex flex-col gap-1 bg-[#0a0a0a]/90 border border-[#242424] rounded p-1 backdrop-blur-xs">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(3, +(z + 0.6).toFixed(1)))}
            className="p-1 text-[#9ca3af] hover:text-[#ff8800]"
            aria-label="Zoom in"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(1, +(z - 0.6).toFixed(1)))}
            className="p-1 text-[#9ca3af] hover:text-[#ff8800]"
            aria-label="Zoom out"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            className="p-1 text-[#9ca3af] hover:text-[#ff8800]"
            aria-label="Reset zoom"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setExpanded((e) => !e)}
            className="p-1 text-[#9ca3af] hover:text-[#ff8800]"
            aria-label="Toggle map height"
          >
            {expanded ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
          </button>
        </div>

        <motion.svg
          viewBox={activeViewBox}
          className="w-full h-full select-none"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5 }}
          role="img"
          aria-label="Madhya Pradesh real GeoJSON constituency map"
        >
          <defs>
            <radialGradient id="mpGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ff8800" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#ff8800" stopOpacity="0" />
            </radialGradient>
          </defs>

          <rect x="0" y="0" width="800" height="560" fill="url(#mpGlow)" />

          {/* Layer 1: Assembly Constituency Polygons */}
          <g>
            {GEO_BUNDLE.assemblies.map((poly) => {
              const seat = byNo.get(poly.ac_no);
              const matched = matchesFilter(seat);
              const isSelected = inspectedSeat?.no === poly.ac_no;
              const isHovered = hoveredSeat?.no === poly.ac_no;
              const fill = getPolygonFill(seat);

              return (
                <path
                  key={poly.ac_no}
                  d={poly.d}
                  fill={fill}
                  fillOpacity={
                    isSelected
                      ? 0.72
                      : isHovered
                        ? 0.58
                        : matched
                          ? layerMode === "ops" && !activeOpsSeats.has(poly.ac_no)
                            ? 0.22
                            : 0.34
                          : 0.08
                  }
                  stroke={
                    isSelected
                      ? "#ffffff"
                      : isHovered
                        ? "#ff8800"
                        : "#1f242c"
                  }
                  strokeWidth={isSelected ? 1.5 / zoom : 0.55 / zoom}
                  className="cursor-pointer transition-all duration-150"
                  onMouseEnter={() => seat && setHoveredSeat(seat)}
                  onMouseLeave={() => setHoveredSeat(null)}
                  onClick={() => seat && onSelectSeat(seat)}
                />
              );
            })}
          </g>

          {/* Layer 2: District Crisp Outlines */}
          <g pointerEvents="none">
            {GEO_BUNDLE.districts.map((dist) => (
              <path
                key={dist.name}
                d={dist.d}
                fill="none"
                stroke="#ffffff"
                strokeOpacity={0.22}
                strokeWidth={0.9 / zoom}
              />
            ))}
          </g>

          {/* Layer 3: Indore Metro & Extra Urban Nodes */}
          <g>
            {extraCitySeats.map((c) => {
              const { x, y } = projectLatLng(c.lat, c.lng);
              const isSelected = inspectedSeat?.no === c.no;
              return (
                <circle
                  key={c.no}
                  cx={x}
                  cy={y}
                  r={(isSelected ? 5 : 3) / zoom}
                  fill={getPartyColor(c.current_party)}
                  stroke="#0a0a0a"
                  strokeWidth={0.8 / zoom}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredSeat(c)}
                  onMouseLeave={() => setHoveredSeat(null)}
                  onClick={() => onSelectSeat(c)}
                />
              );
            })}
          </g>

          {/* Layer 4: Active Ground Ops Pulsing Hotspots */}
          <g pointerEvents="none">
            {Array.from(activeOpsSeats).map((seatNo) => {
              const seat = byNo.get(seatNo);
              if (!seat || !matchesFilter(seat)) return null;
              const { x, y } = projectLatLng(seat.lat, seat.lng);
              return (
                <g key={`ops-${seatNo}`}>
                  <circle
                    cx={x}
                    cy={y}
                    r={8 / zoom}
                    fill="none"
                    stroke="#ff8800"
                    strokeWidth={1.1 / zoom}
                    opacity={0.75}
                  >
                    <animate
                      attributeName="r"
                      from={3 / zoom}
                      to={14 / zoom}
                      dur="2.2s"
                      repeatCount="indefinite"
                    />
                    <animate
                      attributeName="opacity"
                      from="0.9"
                      to="0"
                      dur="2.2s"
                      repeatCount="indefinite"
                    />
                  </circle>
                  <circle
                    cx={x}
                    cy={y}
                    r={2.8 / zoom}
                    fill="#ffffff"
                    stroke="#ff8800"
                    strokeWidth={1.2 / zoom}
                  />
                </g>
              );
            })}
          </g>

          {/* Layer 5: Selected Constituency Beacon */}
          {inspectedPos && (
            <g pointerEvents="none">
              <circle
                cx={inspectedPos.x}
                cy={inspectedPos.y}
                r={12 / zoom}
                fill="none"
                stroke="#ffffff"
                strokeWidth={1.2 / zoom}
                strokeDasharray={`${3 / zoom} ${2 / zoom}`}
              />
              <circle
                cx={inspectedPos.x}
                cy={inspectedPos.y}
                r={4 / zoom}
                fill="#ff8800"
                stroke="#ffffff"
                strokeWidth={1.5 / zoom}
              />
            </g>
          )}
        </motion.svg>

        {/* Legend Pill */}
        <div className="pointer-events-none absolute top-2.5 left-2.5 z-20 flex flex-wrap items-center gap-2.5 rounded border border-[#242424] bg-[#0a0a0a]/90 px-2.5 py-1.5 font-mono-tech text-[10px] backdrop-blur-xs">
          {layerMode === "party" && (
            <>
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#ff8800]" /> BJP
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#38bdf8]" /> INC
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#22c55e]" /> BAP
              </span>
            </>
          )}
          {layerMode === "reservation" && (
            <>
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#64748b]" /> GEN (148)
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#eab308]" /> SC (35)
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#22c55e]" /> ST (47)
              </span>
            </>
          )}
          {layerMode === "ops" && (
            <span className="flex items-center gap-1 text-[#ff8800]">
              <span className="h-2 w-2 rounded-full bg-[#ff8800] animate-pulse" />
              Active Field Ops ({activeOpsSeats.size} seats)
            </span>
          )}
        </div>

        {/* Animated Hover Readout */}
        <AnimatePresence>
          {hoveredSeat && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              transition={{ duration: 0.15 }}
              className="pointer-events-none absolute left-3 bottom-3 z-20 rounded-md border border-[#ff8800]/60 bg-[#0a0a0a]/95 px-3 py-2 font-mono-tech text-[11px] shadow-2xl backdrop-blur-md"
            >
              <div className="flex items-center gap-2 text-white font-semibold">
                <span className="text-[#ff8800]">#{hoveredSeat.no}</span>
                <span>{hoveredSeat.name}</span>
                <span className="text-[10px] px-1 rounded bg-[#1a1a1a] text-[#9ca3af]">
                  {hoveredSeat.reserved_for}
                </span>
              </div>
              <div className="text-[#d1d5db] mt-0.5">
                {hoveredSeat.primary_district} ({hoveredSeat.division ?? "MP"}) ·{" "}
                {hoveredSeat.current_mla}{" "}
                <span style={{ color: getPartyColor(hoveredSeat.current_party) }}>
                  ({hoveredSeat.current_party})
                </span>
              </div>
              <div className="text-[#6b7280] text-[10px] mt-0.5">
                Margin {hoveredSeat.margin_2023?.toLocaleString("en-IN") ?? "—"} ·{" "}
                {hoveredSeat.villages_count} villages ·{" "}
                {hoveredSeat.lat.toFixed(3)}°N, {hoveredSeat.lng.toFixed(3)}°E
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

/** Mini MP Polygon Locator for individual Constituency Dossier pages */
export function MPMiniSeatMap({ seat }: { seat: Constituency }) {
  const pos = projectLatLng(seat.lat, seat.lng);
  const poly = GEO_BUNDLE.assemblies.find((a) => a.ac_no === seat.no);

  return (
    <div className="rounded-md border border-[#242424] bg-[#070707] p-2 relative overflow-hidden">
      <div className="font-mono-tech text-[9px] uppercase tracking-widest text-[#6b7280] mb-1 flex items-center justify-between">
        <span>MP Locator</span>
        <span className="text-[#ff8800]">AC #{seat.no}</span>
      </div>
      <svg
        viewBox={GEO_BUNDLE.viewBox}
        className="w-full h-36"
        role="img"
        aria-label={`Location of ${seat.name} in Madhya Pradesh`}
      >
        {GEO_BUNDLE.districts.map((dist) => (
          <path
            key={dist.name}
            d={dist.d}
            fill="#141414"
            stroke="#2a2a2a"
            strokeWidth={0.8}
          />
        ))}
        {poly && (
          <path
            d={poly.d}
            fill={getPartyColor(seat.current_party)}
            fillOpacity={0.65}
            stroke="#ffffff"
            strokeWidth={1.6}
          />
        )}
        <circle
          cx={pos.x}
          cy={pos.y}
          r={14}
          fill="none"
          stroke="#ff8800"
          strokeWidth={1.5}
        >
          <animate
            attributeName="r"
            from="6"
            to="22"
            dur="2s"
            repeatCount="indefinite"
          />
          <animate
            attributeName="opacity"
            from="0.95"
            to="0"
            dur="2s"
            repeatCount="indefinite"
          />
        </circle>
        <circle
          cx={pos.x}
          cy={pos.y}
          r={5}
          fill="#ff8800"
          stroke="#ffffff"
          strokeWidth={1.5}
        />
      </svg>
    </div>
  );
}
