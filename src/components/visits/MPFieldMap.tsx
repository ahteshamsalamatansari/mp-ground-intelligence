"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useRef } from "react";
import type { Constituency, GroundVisit, VisitStatus } from "@/types/mp-intel";

interface MPFieldMapProps {
  constituencies: Constituency[];
  visits: GroundVisit[];
  showAllSeats: boolean;
  focusedVisitId: string | null;
  onSelectVisit: (visit: GroundVisit) => void;
  onScheduleAtSeat: (constituencyNo: number) => void;
}

const VISIT_STATUS_COLOR: Record<VisitStatus, string> = {
  Planned: "#ff8800",
  "In Field": "#22c55e",
  Completed: "#38bdf8",
  Cancelled: "#6b7280",
};

export function MPFieldMap({
  constituencies,
  visits,
  showAllSeats,
  focusedVisitId,
  onSelectVisit,
  onScheduleAtSeat,
}: MPFieldMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const geoLayerRef = useRef<L.LayerGroup | null>(null);
  const seatsLayerRef = useRef<L.LayerGroup | null>(null);
  const visitsLayerRef = useRef<L.LayerGroup | null>(null);
  const onScheduleRef = useRef(onScheduleAtSeat);
  const onSelectVisitRef = useRef(onSelectVisit);

  useEffect(() => {
    onScheduleRef.current = onScheduleAtSeat;
    onSelectVisitRef.current = onSelectVisit;
  }, [onScheduleAtSeat, onSelectVisit]);

  // Initialize map once + load real MP GeoJSON polygon boundaries
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [23.55, 78.4],
      zoom: 6,
      minZoom: 5,
      maxZoom: 15,
      zoomControl: true,
    });

    L.tileLayer(
      "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
      {
        attribution: "&copy; OpenStreetMap &copy; CARTO",
        subdomains: "abcd",
        maxZoom: 19,
      }
    ).addTo(map);

    geoLayerRef.current = L.layerGroup().addTo(map);
    seatsLayerRef.current = L.layerGroup().addTo(map);
    visitsLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    let cancelled = false;

    // Fetch real Madhya Pradesh constituency & district GeoJSON polygons
    Promise.all([
      fetch("/geo/mp-assembly.geojson").then((r) => r.json()),
      fetch("/geo/mp-districts.geojson").then((r) => r.json()),
    ])
      .then(([assemblyGeo, districtsGeo]) => {
        if (cancelled || !geoLayerRef.current) return;

        L.geoJSON(assemblyGeo, {
          style: {
            color: "#ff8800",
            weight: 0.7,
            opacity: 0.25,
            fillColor: "#ff8800",
            fillOpacity: 0.04,
          },
          onEachFeature: (feature, layer) => {
            const acNo = Number(feature.properties?.ac_no);
            const acName = feature.properties?.ac_name || `AC #${acNo}`;
            const distName = feature.properties?.dist_name || "";

            layer.on("mouseover", () => {
              (layer as L.Path).setStyle({
                fillOpacity: 0.18,
                weight: 1.4,
                opacity: 0.7,
              });
            });
            layer.on("mouseout", () => {
              (layer as L.Path).setStyle({
                fillOpacity: 0.04,
                weight: 0.7,
                opacity: 0.25,
              });
            });

            const container = document.createElement("div");
            container.className = "space-y-1.5 text-xs";
            container.innerHTML = `
              <div style="font-weight:700;color:#fff;">#${acNo} ${acName}</div>
              <div style="color:#9ca3af;font-size:11px;">${distName}</div>
            `;
            const btn = document.createElement("button");
            btn.type = "button";
            btn.textContent = "+ Plan Visit in Seat";
            btn.style.cssText =
              "margin-top:4px;padding:4px 8px;border-radius:4px;background:#ff8800;color:#000;font-weight:600;font-size:11px;cursor:pointer;border:none;";
            btn.onclick = () => onScheduleRef.current(acNo);
            container.appendChild(btn);

            layer.bindPopup(container);
          },
        }).addTo(geoLayerRef.current);

        L.geoJSON(districtsGeo, {
          interactive: false,
          style: {
            color: "#ffffff",
            weight: 1.1,
            opacity: 0.28,
            fillOpacity: 0,
          },
        }).addTo(geoLayerRef.current);
      })
      .catch(() => {
        // Non-fatal if static geojson fetch fails
      });

    return () => {
      cancelled = true;
      map.remove();
      mapRef.current = null;
      geoLayerRef.current = null;
      seatsLayerRef.current = null;
      visitsLayerRef.current = null;
    };
  }, []);

  // Render 230 constituency dots layer
  useEffect(() => {
    const layer = seatsLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    if (!showAllSeats) return;

    for (const c of constituencies) {
      const marker = L.circleMarker([c.lat, c.lng], {
        radius: 3.5,
        color: "#1a1a1a",
        weight: 0.8,
        fillColor:
          c.current_party === "BJP"
            ? "#ff8800"
            : c.current_party === "INC"
              ? "#38bdf8"
              : "#22c55e",
        fillOpacity: 0.65,
      });

      const container = document.createElement("div");
      container.className = "space-y-1.5 text-xs";
      container.innerHTML = `
        <div style="font-weight:700;color:#fff;">#${c.no} ${c.name} (${c.reserved_for})</div>
        <div style="color:#9ca3af;font-size:11px;">${c.primary_district} · ${c.current_mla} (${c.current_party})</div>
      `;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = "+ Schedule Visit Here";
      btn.style.cssText =
        "margin-top:4px;padding:4px 8px;border-radius:4px;background:#ff8800;color:#000;font-weight:600;font-size:11px;cursor:pointer;border:none;";
      btn.onclick = () => onScheduleRef.current(c.no);
      container.appendChild(btn);

      marker.bindPopup(container);
      marker.addTo(layer);
    }
  }, [constituencies, showAllSeats]);

  // Render scheduled visits layer
  useEffect(() => {
    const layer = visitsLayerRef.current;
    const map = mapRef.current;
    if (!layer || !map) return;
    layer.clearLayers();

    for (const v of visits) {
      if (!Number.isFinite(v.lat) || !Number.isFinite(v.lng)) continue;
      const isFocused = v.id === focusedVisitId;
      const color = VISIT_STATUS_COLOR[v.status] ?? "#ff8800";

      const marker = L.circleMarker([v.lat, v.lng], {
        radius: isFocused ? 10.5 : 8,
        color: isFocused ? "#ffffff" : "#0a0a0a",
        weight: isFocused ? 2.5 : 1.5,
        fillColor: color,
        fillOpacity: 0.95,
      });

      marker.bindPopup(`
        <div style="min-width:190px;font-size:11px;line-height:1.45;">
          <div style="color:${color};font-weight:700;text-transform:uppercase;font-size:10px;">${v.status} · ${v.visit_date}</div>
          <div style="color:#fff;font-weight:700;font-size:13px;margin-top:2px;">#${v.constituency_no} ${v.constituency_name}</div>
          <div style="color:#d1d5db;margin-top:2px;">${v.location_name}</div>
          <div style="color:#9ca3af;margin-top:4px;">Contact: ${v.contact_name || "TBD"} ${v.contact_phone ? `(${v.contact_phone})` : ""}</div>
        </div>
      `);

      marker.on("click", () => {
        onSelectVisitRef.current(v);
      });

      marker.addTo(layer);

      if (isFocused) {
        map.flyTo([v.lat, v.lng], Math.max(map.getZoom(), 9), {
          duration: 0.6,
        });
        marker.openPopup();
      }
    }
  }, [visits, focusedVisitId]);

  return (
    <div
      ref={containerRef}
      className="w-full h-[380px] sm:h-[460px] rounded border border-[#242424] overflow-hidden z-0"
    />
  );
}
