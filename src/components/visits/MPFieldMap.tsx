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
  const seatsLayerRef = useRef<L.LayerGroup | null>(null);
  const visitsLayerRef = useRef<L.LayerGroup | null>(null);

  // Initialize map once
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

    seatsLayerRef.current = L.layerGroup().addTo(map);
    visitsLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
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
        radius: 4,
        color: "#262626",
        weight: 1,
        fillColor:
          c.current_party === "BJP"
            ? "#ff8800"
            : c.current_party === "INC"
              ? "#38bdf8"
              : "#22c55e",
        fillOpacity: 0.45,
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
      btn.onclick = () => onScheduleAtSeat(c.no);
      container.appendChild(btn);

      marker.bindPopup(container);
      marker.addTo(layer);
    }
  }, [constituencies, showAllSeats, onScheduleAtSeat]);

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
        radius: isFocused ? 10 : 7.5,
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
        onSelectVisit(v);
      });

      marker.addTo(layer);

      if (isFocused) {
        map.flyTo([v.lat, v.lng], Math.max(map.getZoom(), 9), {
          duration: 0.6,
        });
        marker.openPopup();
      }
    }
  }, [visits, focusedVisitId, onSelectVisit]);

  return (
    <div
      ref={containerRef}
      className="w-full h-[380px] sm:h-[460px] rounded border border-[#242424] overflow-hidden z-0"
    />
  );
}
