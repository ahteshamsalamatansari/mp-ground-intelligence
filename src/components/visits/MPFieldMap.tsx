"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useRef } from "react";
import { useTheme } from "@/components/theme/useTheme";
import type { Constituency, GroundVisit, VisitStatus } from "@/types/mp-intel";

interface MPFieldMapProps {
  constituencies: Constituency[];
  visits: GroundVisit[];
  showAllSeats: boolean;
  focusedVisitId: string | null;
  onSelectVisit: (visit: GroundVisit) => void;
  onScheduleAtSeat: (constituencyNo: number) => void;
  heightClass?: string;
}

const VISIT_STATUS_VAR: Record<VisitStatus, string> = {
  Planned: "--accent",
  "In Field": "--info",
  Completed: "--success",
  Cancelled: "--fg-subtle",
};

// OpenStreetMap standard tiles (no API key). The dark variant is produced by a
// CSS filter on `.mpgi-tiles` (see globals.css), so one tile source serves both themes.
const TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";

function cssVar(name: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || "#888";
}

function escapeHtml(value: string | number | null | undefined) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) =>
    ch === "&" ? "&amp;" : ch === "<" ? "&lt;" : ch === ">" ? "&gt;" : ch === '"' ? "&quot;" : "&#39;"
  );
}

function partyVar(party: string) {
  return party === "BJP" ? "--party-bjp" : party === "INC" ? "--party-inc" : party === "BAP" ? "--party-bap" : "--party-other";
}

function popupButton(label: string, onClick: () => void) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.textContent = label;
  btn.className = "btn btn-primary btn-sm";
  btn.style.marginTop = "8px";
  btn.onclick = onClick;
  return btn;
}

export function MPFieldMap({
  constituencies,
  visits,
  showAllSeats,
  focusedVisitId,
  onSelectVisit,
  onScheduleAtSeat,
  heightClass = "h-[380px] sm:h-[480px]",
}: MPFieldMapProps) {
  const { resolvedTheme } = useTheme();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileRef = useRef<L.TileLayer | null>(null);
  const assemblyRef = useRef<L.GeoJSON | null>(null);
  const districtRef = useRef<L.GeoJSON | null>(null);
  const seatsLayerRef = useRef<L.LayerGroup | null>(null);
  const visitsLayerRef = useRef<L.LayerGroup | null>(null);
  const onScheduleRef = useRef(onScheduleAtSeat);
  const onSelectVisitRef = useRef(onSelectVisit);

  useEffect(() => {
    onScheduleRef.current = onScheduleAtSeat;
    onSelectVisitRef.current = onSelectVisit;
  }, [onScheduleAtSeat, onSelectVisit]);

  // Initialise map once + load MP boundary GeoJSON
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [23.55, 78.4],
      zoom: 6,
      minZoom: 5,
      maxZoom: 15,
      zoomControl: true,
    });

    tileRef.current = L.tileLayer(TILE_URL, {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
      className: "mpgi-tiles",
    }).addTo(map);

    const geoGroup = L.layerGroup().addTo(map);
    seatsLayerRef.current = L.layerGroup().addTo(map);
    visitsLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    let cancelled = false;

    Promise.all([
      fetch("/geo/mp-assembly.geojson").then((r) => r.json()),
      fetch("/geo/mp-districts.geojson").then((r) => r.json()),
    ])
      .then(([assemblyGeo, districtsGeo]) => {
        if (cancelled) return;
        const accent = cssVar("--accent");
        assemblyRef.current = L.geoJSON(assemblyGeo, {
          style: { color: accent, weight: 0.7, opacity: 0.3, fillColor: accent, fillOpacity: 0.03 },
          onEachFeature: (feature, layer) => {
            const acNo = Number(feature.properties?.ac_no);
            const acName = feature.properties?.ac_name || `AC ${acNo}`;
            const distName = feature.properties?.dist_name || "";
            layer.on("mouseover", () => (layer as L.Path).setStyle({ fillOpacity: 0.16, weight: 1.4, opacity: 0.8 }));
            layer.on("mouseout", () => (layer as L.Path).setStyle({ fillOpacity: 0.03, weight: 0.7, opacity: 0.3 }));
            const container = document.createElement("div");
            container.innerHTML = `<div style="font-weight:700;font-size:13px;">AC ${escapeHtml(acNo)} · ${escapeHtml(acName)}</div><div style="color:var(--fg-muted);font-size:12px;">${escapeHtml(distName)}</div>`;
            container.appendChild(popupButton("Plan a visit here", () => onScheduleRef.current(acNo)));
            layer.bindPopup(container);
          },
        }).addTo(geoGroup);

        districtRef.current = L.geoJSON(districtsGeo, {
          interactive: false,
          style: { color: cssVar("--map-district"), weight: 1, opacity: 0.45, fillOpacity: 0 },
        }).addTo(geoGroup);
      })
      .catch(() => {
        // Non-fatal: the base map still works without boundary overlays.
      });

    return () => {
      cancelled = true;
      map.remove();
      mapRef.current = null;
      tileRef.current = null;
      assemblyRef.current = null;
      districtRef.current = null;
      seatsLayerRef.current = null;
      visitsLayerRef.current = null;
    };
  }, []);

  // Swap basemap + overlay colours when the theme changes
  useEffect(() => {
    const accent = cssVar("--accent");
    assemblyRef.current?.setStyle({ color: accent, fillColor: accent });
    districtRef.current?.setStyle({ color: cssVar("--map-district") });
  }, [resolvedTheme]);

  // Constituency centroid markers
  useEffect(() => {
    const layer = seatsLayerRef.current;
    if (!layer) return;
    layer.clearLayers();
    if (!showAllSeats) return;
    const stroke = cssVar("--surface");

    for (const c of constituencies) {
      const marker = L.circleMarker([c.lat, c.lng], {
        radius: 3.5,
        color: stroke,
        weight: 0.8,
        fillColor: cssVar(partyVar(c.current_party)),
        fillOpacity: 0.8,
      });
      const container = document.createElement("div");
      container.innerHTML = `<div style="font-weight:700;font-size:13px;">AC ${c.no} · ${escapeHtml(c.name)} (${escapeHtml(c.reserved_for)})</div><div style="color:var(--fg-muted);font-size:12px;">${escapeHtml(c.primary_district)} · ${escapeHtml(c.current_mla)} (${escapeHtml(c.current_party)})</div>`;
      container.appendChild(popupButton("Schedule a visit", () => onScheduleRef.current(c.no)));
      marker.bindPopup(container);
      marker.addTo(layer);
    }
  }, [constituencies, showAllSeats, resolvedTheme]);

  // Visit markers
  useEffect(() => {
    const layer = visitsLayerRef.current;
    const map = mapRef.current;
    if (!layer || !map) return;
    layer.clearLayers();
    const fg = cssVar("--fg");
    const surface = cssVar("--surface");

    for (const v of visits) {
      if (!Number.isFinite(v.lat) || !Number.isFinite(v.lng)) continue;
      const isFocused = v.id === focusedVisitId;
      const color = cssVar(VISIT_STATUS_VAR[v.status] ?? "--accent");

      const marker = L.circleMarker([v.lat, v.lng], {
        radius: isFocused ? 10 : 7.5,
        color: isFocused ? fg : surface,
        weight: isFocused ? 2.5 : 1.5,
        fillColor: color,
        fillOpacity: 0.95,
      });

      marker.bindPopup(
        `<div style="min-width:190px;font-size:12px;line-height:1.45;">
          <div style="font-weight:700;text-transform:uppercase;font-size:10.5px;letter-spacing:.04em;color:var(--fg-muted);">${escapeHtml(v.status)} · ${escapeHtml(v.visit_date)}</div>
          <div style="font-weight:700;font-size:13.5px;margin-top:2px;">AC ${escapeHtml(v.constituency_no)} · ${escapeHtml(v.constituency_name)}</div>
          <div style="margin-top:2px;">${escapeHtml(v.location_name)}</div>
          <div style="color:var(--fg-muted);margin-top:4px;">Contact: ${escapeHtml(v.contact_name || "TBD")} ${v.contact_phone ? `(${escapeHtml(v.contact_phone)})` : ""}</div>
        </div>`
      );
      marker.on("click", () => onSelectVisitRef.current(v));
      marker.addTo(layer);

      if (isFocused) {
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (reduce) map.setView([v.lat, v.lng], Math.max(map.getZoom(), 9));
        else map.flyTo([v.lat, v.lng], Math.max(map.getZoom(), 9), { duration: 0.6 });
        marker.openPopup();
      }
    }
  }, [visits, focusedVisitId, resolvedTheme]);

  return (
    <div
      ref={containerRef}
      role="application"
      aria-label="Ground visit map of Madhya Pradesh"
      className={`z-0 w-full overflow-hidden rounded-lg border border-line ${heightClass}`}
    />
  );
}
