"use client";

import type { Constituency } from "@/types/mp-intel";

interface ConstituencySelectProps {
  constituencies: Constituency[];
  value: number;
  onChange: (constituencyNo: number) => void;
  className?: string;
}

export function ConstituencySelect({
  constituencies,
  value,
  onChange,
  className = "",
}: ConstituencySelectProps) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className={`h-9 w-full rounded border border-[#242424] bg-[#0a0a0a] px-2.5 text-xs text-white font-mono-tech focus:outline-none focus:border-[#ff8800] ${className}`}
    >
      {constituencies.map((c) => (
        <option key={c.no} value={c.no}>
          #{c.no} {c.name} ({c.primary_district})
        </option>
      ))}
    </select>
  );
}
