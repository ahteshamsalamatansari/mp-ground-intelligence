"use client";

import type { Constituency } from "@/types/mp-intel";

interface ConstituencySelectProps {
  constituencies: Constituency[];
  value: number;
  onChange: (constituencyNo: number) => void;
  className?: string;
  id?: string;
}

export function ConstituencySelect({ constituencies, value, onChange, className = "", id }: ConstituencySelectProps) {
  return (
    <select id={id} value={value} onChange={(e) => onChange(Number(e.target.value))} className={`field ${className}`}>
      {constituencies.map((c) => (
        <option key={c.no} value={c.no}>
          #{c.no} {c.name} ({c.primary_district})
        </option>
      ))}
    </select>
  );
}
