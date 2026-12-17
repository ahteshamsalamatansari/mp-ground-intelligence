"use client";

import { motion } from "motion/react";
import { useState } from "react";
import { Check, Database, Keyboard, Monitor, Moon, Palette, Sparkles, Sun, Trash2 } from "lucide-react";
import type { ThemePreference } from "@/components/theme/theme-config";
import { useTheme } from "@/components/theme/useTheme";
import { Badge, ConfirmDialog, PageHeader, SectionCard } from "@/components/ui/primitives";

const THEMES: Array<{ value: ThemePreference; label: string; icon: typeof Sun; hint: string }> = [
  { value: "light", label: "Light", icon: Sun, hint: "Default" },
  { value: "dark", label: "Dark", icon: Moon, hint: "Low-light work" },
  { value: "system", label: "System", icon: Monitor, hint: "Follow device" },
];

const OPS_KEYS = ["issues", "stories", "evidence", "visits", "episodes"].map((e) => `mp-intel-ops-${e}`);

export function SettingsView({
  sourceMode,
  supabaseConfigured,
  openAiConfigured,
  counts,
}: {
  sourceMode: "supabase" | "local-seed";
  supabaseConfigured: boolean;
  openAiConfigured: boolean;
  counts: { constituencies: number; districts: number; lokSabha: number };
}) {
  const { preference, setPreference } = useTheme();
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetDone, setResetDone] = useState(false);

  const resetLocal = () => {
    for (const key of OPS_KEYS) window.localStorage.removeItem(key);
    for (let i = window.localStorage.length - 1; i >= 0; i--) {
      const k = window.localStorage.key(i);
      if (k?.startsWith("mp-intel-notes-")) window.localStorage.removeItem(k);
    }
    for (const key of OPS_KEYS) window.dispatchEvent(new CustomEvent("mp-intel-ops-change", { detail: key }));
    window.dispatchEvent(new StorageEvent("storage"));
    setConfirmReset(false);
    setResetDone(true);
  };

  return (
    <div className="max-w-4xl space-y-5">
      <PageHeader eyebrow="Workspace" title="Settings" description="Appearance, data source status and workspace data on this device." />

      <SectionCard title="Appearance" icon={Palette} description="Saved in this browser.">
        <div role="radiogroup" aria-label="Theme" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {THEMES.map((t) => {
            const Icon = t.icon;
            const active = preference === t.value;
            return (
              <button
                key={t.value}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setPreference(t.value)}
                className={`relative flex items-center gap-3 rounded-lg border p-3 text-left transition-colors ${
                  active ? "border-accent bg-accent/6" : "border-line hover:border-line-strong"
                }`}
              >
                <span className={`flex h-9 w-9 items-center justify-center rounded-md ${active ? "bg-accent text-accent-fg" : "bg-surface-2 text-fg-muted"}`}>
                  <Icon className="h-4 w-4" />
                </span>
                <span>
                  <span className="block text-[13.5px] font-semibold text-fg">{t.label}</span>
                  <span className="block text-[12px] text-fg-muted">{t.hint}</span>
                </span>
                {active && (
                  <motion.span layoutId="theme-check" className="absolute right-3 top-3 text-accent-ink">
                    <Check className="h-4 w-4" />
                  </motion.span>
                )}
              </button>
            );
          })}
        </div>
      </SectionCard>

      <SectionCard title="Data source" icon={Database}>
        <dl className="divide-y divide-line text-[13px]">
          <div className="flex items-center justify-between gap-3 py-2.5">
            <dt className="text-fg-muted">Operational data (issues, stories, visits, evidence, episodes)</dt>
            <dd>{sourceMode === "supabase" ? <Badge tone="success" dot>Supabase live</Badge> : <Badge tone="warning" dot>Browser storage</Badge>}</dd>
          </div>
          <div className="flex items-center justify-between gap-3 py-2.5">
            <dt className="text-fg-muted">Supabase credentials</dt>
            <dd>{supabaseConfigured ? <Badge tone="success">Configured</Badge> : <Badge>Not configured</Badge>}</dd>
          </div>
          <div className="flex items-center justify-between gap-3 py-2.5">
            <dt className="flex items-center gap-1.5 text-fg-muted">
              <Sparkles className="h-3.5 w-3.5" /> AI script briefs (OpenAI)
            </dt>
            <dd>{openAiConfigured ? <Badge tone="success">Configured</Badge> : <Badge>Data-only fallback</Badge>}</dd>
          </div>
          <div className="flex items-center justify-between gap-3 py-2.5">
            <dt className="text-fg-muted">Reference dataset</dt>
            <dd className="text-fg tabular">
              {counts.constituencies} seats · {counts.districts} districts · {counts.lokSabha} Lok Sabha
            </dd>
          </div>
        </dl>
        {sourceMode === "local-seed" && (
          <p className="mt-3 rounded-lg bg-warning/10 p-3 text-[12.5px] leading-relaxed text-warning-ink">
            Supabase is not connected, so changes you make are stored only in this browser. Add the Supabase environment variables, run the migration and{" "}
            <code className="font-mono">npm run seed:supabase</code> to share data across devices.
          </p>
        )}
      </SectionCard>

      {sourceMode === "local-seed" && (
        <SectionCard title="Workspace data on this device" icon={Trash2}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="max-w-xl text-[13px] text-fg-muted">
              Remove the issues, stories, visits, evidence, episodes and constituency notes saved in this browser and return to the starter records.
            </p>
            <button type="button" className="btn btn-secondary btn-danger" onClick={() => setConfirmReset(true)}>
              <Trash2 className="h-4 w-4" /> Reset local data
            </button>
          </div>
          {resetDone && (
            <p role="status" className="mt-3 text-[12.5px] text-success-ink">
              Local data cleared. Starter records are shown again.
            </p>
          )}
        </SectionCard>
      )}

      <SectionCard title="Keyboard shortcuts" icon={Keyboard}>
        <ul className="divide-y divide-line text-[13px]">
          {[
            { k: "Ctrl / ⌘ + K", d: "Search seats, MLAs, districts and pages" },
            { k: "Ctrl / ⌘ + \\", d: "Collapse or expand the sidebar" },
            { k: "Esc", d: "Close dialogs and menus" },
          ].map((s) => (
            <li key={s.k} className="flex items-center justify-between py-2">
              <span className="text-fg-muted">{s.d}</span>
              <kbd className="rounded border border-line bg-surface-2 px-2 py-0.5 text-[12px] font-medium text-fg">{s.k}</kbd>
            </li>
          ))}
        </ul>
      </SectionCard>

      <ConfirmDialog
        open={confirmReset}
        title="Reset local workspace data?"
        description="Everything you created or edited in this browser will be removed. This cannot be undone."
        confirmLabel="Reset data"
        onCancel={() => setConfirmReset(false)}
        onConfirm={resetLocal}
      />
    </div>
  );
}
