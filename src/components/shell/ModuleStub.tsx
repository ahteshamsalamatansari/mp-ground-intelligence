import Link from "next/link";
import { ArrowLeft, Wrench } from "lucide-react";
import { AppShell } from "@/components/shell/AppShell";

interface ModuleStubProps {
  title: string;
  hourLabel: string;
  description: string;
  plannedFeatures: string[];
  sourceMode: "supabase" | "local-seed";
  counts: {
    constituencies: number;
    issues: number;
    stories: number;
    visits: number;
    evidence: number;
    episodes: number;
  };
}

export function ModuleStub({
  title,
  hourLabel,
  description,
  plannedFeatures,
  sourceMode,
  counts,
}: ModuleStubProps) {
  return (
    <AppShell sourceMode={sourceMode} counts={counts}>
      <div className="max-w-3xl mx-auto mt-8 rounded-md border border-[#242424] bg-[#111111] p-6 space-y-5">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-md border border-[#ff8800]/40 bg-[#ff8800]/10 flex items-center justify-center text-[#ff8800]">
              <Wrench className="h-4 w-4" />
            </div>
            <div>
              <div className="font-mono-tech text-[10px] uppercase tracking-widest text-[#ff8800]">
                {hourLabel}
              </div>
              <h1 className="font-display text-xl font-bold text-white">
                {title}
              </h1>
            </div>
          </div>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#242424] bg-[#161616] text-xs font-mono-tech text-[#d1d5db] hover:border-[#ff8800] hover:text-white transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Command Overview
          </Link>
        </div>

        <p className="text-sm text-[#9ca3af] leading-relaxed">{description}</p>

        <div className="border-t border-[#242424] pt-4">
          <div className="font-mono-tech text-[10px] uppercase tracking-widest text-[#6b7280] mb-3">
            Schema &amp; Data Ready · Scheduled Features
          </div>
          <ul className="grid sm:grid-cols-2 gap-2.5">
            {plannedFeatures.map((feat) => (
              <li
                key={feat}
                className="rounded border border-[#242424] bg-[#0d0d0d] px-3 py-2 text-xs text-[#d1d5db] flex items-center gap-2"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#ff8800]" />
                {feat}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </AppShell>
  );
}
