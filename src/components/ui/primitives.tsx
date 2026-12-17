"use client";

import { AnimatePresence, motion } from "motion/react";
import { Inbox, Search, X } from "lucide-react";
import { useEffect, useId, useRef } from "react";
import type { LucideIcon } from "lucide-react";

const EASE = [0.22, 1, 0.36, 1] as const;

/* ---------------- Page header ---------------- */

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  meta,
}: {
  eyebrow?: string;
  title: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  meta?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        {eyebrow && <div className="eyebrow mb-1.5">{eyebrow}</div>}
        <h1 className="text-[26px] font-bold leading-tight tracking-tight text-fg sm:text-[28px]">
          {title}
        </h1>
        {description && (
          <p className="mt-1.5 max-w-2xl text-[13.5px] leading-relaxed text-fg-muted">
            {description}
          </p>
        )}
        {meta && <div className="mt-2.5 flex flex-wrap items-center gap-2">{meta}</div>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

/* ---------------- Section card ---------------- */

export function SectionCard({
  title,
  description,
  icon: Icon,
  actions,
  children,
  className = "",
  bodyClassName = "p-4",
}: {
  title?: React.ReactNode;
  description?: React.ReactNode;
  icon?: LucideIcon;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={`card flex flex-col ${className}`}>
      {(title || actions) && (
        <header className="flex items-start justify-between gap-3 border-b border-line px-4 py-3">
          <div className="min-w-0">
            <h2 className="flex items-center gap-2 text-[15px] font-semibold text-fg">
              {Icon && <Icon className="h-4 w-4 text-fg-subtle" />}
              {title}
            </h2>
            {description && (
              <p className="mt-0.5 text-[12px] text-fg-muted">{description}</p>
            )}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={`flex-1 ${bodyClassName}`}>{children}</div>
    </section>
  );
}

/* ---------------- Stat card ---------------- */

export function StatCard({
  label,
  value,
  context,
  icon: Icon,
  accent = false,
}: {
  label: string;
  value: React.ReactNode;
  context?: React.ReactNode;
  icon?: LucideIcon;
  accent?: boolean;
}) {
  return (
    <div className="card relative h-full overflow-hidden p-4">
      {accent && <span className="absolute inset-y-0 left-0 w-[3px] bg-accent" />}
      <div className="flex items-start justify-between gap-2">
        <span className="text-[12px] font-medium text-fg-muted">{label}</span>
        {Icon && (
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-surface-2 text-fg-muted">
            <Icon className="h-3.5 w-3.5" />
          </span>
        )}
      </div>
      <div className="mt-1.5 text-[26px] font-bold leading-none tracking-tight text-fg tabular">
        {value}
      </div>
      {context && (
        <div className="mt-2 text-[12px] leading-snug text-fg-muted">{context}</div>
      )}
    </div>
  );
}

/* ---------------- Badges ---------------- */

export type Tone = "neutral" | "accent" | "success" | "warning" | "danger" | "info";

const TONE_CLASS: Record<Tone, string> = {
  neutral: "bg-surface-2 text-fg-muted",
  accent: "bg-accent/14 text-accent-ink",
  success: "bg-success/12 text-success-ink",
  warning: "bg-warning/14 text-warning-ink",
  danger: "bg-danger/12 text-danger-ink",
  info: "bg-info/12 text-info-ink",
};

const DOT_CLASS: Record<Tone, string> = {
  neutral: "bg-fg-subtle",
  accent: "bg-accent",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
  info: "bg-info",
};

export function Badge({
  tone = "neutral",
  dot = false,
  children,
  className = "",
  title,
}: {
  tone?: Tone;
  dot?: boolean;
  children: React.ReactNode;
  className?: string;
  title?: string;
}) {
  return (
    <span title={title} className={`badge ${TONE_CLASS[tone]} ${className}`}>
      {dot && <span className={`h-1.5 w-1.5 rounded-full ${DOT_CLASS[tone]}`} />}
      {children}
    </span>
  );
}

export const SEVERITY_TONE: Record<string, Tone> = {
  Low: "neutral",
  Medium: "info",
  High: "warning",
  Critical: "danger",
};

export const ISSUE_STATUS_TONE: Record<string, Tone> = {
  Open: "accent",
  Investigating: "info",
  Verified: "success",
  Resolved: "neutral",
};

export const PRIORITY_TONE: Record<string, Tone> = {
  Normal: "neutral",
  High: "warning",
  Urgent: "danger",
};

export const STORY_STATUS_TONE: Record<string, Tone> = {
  Lead: "neutral",
  "Field Check": "info",
  Confirmed: "warning",
  Greenlit: "success",
};

export const VISIT_STATUS_TONE: Record<string, Tone> = {
  Planned: "accent",
  "In Field": "info",
  Completed: "success",
  Cancelled: "neutral",
};

export const STAGE_TONE: Record<string, Tone> = {
  Research: "neutral",
  Script: "info",
  Shoot: "warning",
  Edit: "accent",
  Published: "success",
};

/* ---------------- Search input ---------------- */

export function SearchInput({
  value,
  onChange,
  placeholder,
  className = "",
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  className?: string;
  label?: string;
}) {
  return (
    <div className={`relative ${className}`}>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-subtle" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={label ?? placeholder ?? "Search"}
        className="field pl-9"
      />
    </div>
  );
}

/* ---------------- Segmented control / tabs ---------------- */

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
  size = "md",
}: {
  value: T;
  onChange: (v: T) => void;
  options: Array<{ value: T; label: string; icon?: LucideIcon; count?: number }>;
  label: string;
  size?: "sm" | "md";
}) {
  const id = useId();
  return (
    <div
      role="tablist"
      aria-label={label}
      className="inline-flex items-center gap-0.5 rounded-lg border border-line bg-surface-2 p-0.5"
    >
      {options.map((opt) => {
        const active = opt.value === value;
        const Icon = opt.icon;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={`relative inline-flex items-center gap-1.5 rounded-md font-medium transition-colors ${
              size === "sm" ? "h-6 px-2 text-[11.5px]" : "h-7 px-2.5 text-[12.5px]"
            } ${active ? "text-fg" : "text-fg-muted hover:text-fg"}`}
          >
            {active && (
              <motion.span
                layoutId={`seg-${id}`}
                transition={{ type: "spring", stiffness: 500, damping: 38 }}
                className="absolute inset-0 rounded-md border border-line bg-surface shadow-card"
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              {Icon && <Icon className="h-3.5 w-3.5" />}
              {opt.label}
              {opt.count !== undefined && (
                <span className="tabular text-[11px] text-fg-subtle">{opt.count}</span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/* ---------------- Empty / error / loading states ---------------- */

export function EmptyState({
  icon: Icon = Inbox,
  title,
  description,
  action,
}: {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-line-strong px-6 py-12 text-center">
      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-surface-2 text-fg-subtle">
        <Icon className="h-5 w-5" />
      </span>
      <h3 className="mt-3 text-[14px] font-semibold text-fg">{title}</h3>
      {description && (
        <p className="mt-1 max-w-sm text-[13px] text-fg-muted">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorBanner({ message }: { message: string | null }) {
  return (
    <AnimatePresence>
      {message && (
        <motion.div
          role="alert"
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          className="rounded-lg border border-danger/40 bg-danger/8 px-3 py-2 text-[13px] text-danger-ink"
        >
          {message}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ---------------- Modal ---------------- */

export function Modal({
  open,
  onClose,
  title,
  eyebrow,
  description,
  children,
  footer,
  onSubmit,
  size = "md",
}: {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  eyebrow?: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  onSubmit?: (e: React.FormEvent<HTMLFormElement>) => void;
  size?: "sm" | "md" | "lg";
}) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseRef.current();
      if (e.key === "Tab" && panelRef.current) {
        const focusables = panelRef.current.querySelectorAll<HTMLElement>(
          'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const t = window.setTimeout(() => {
      const target = panelRef.current?.querySelector<HTMLElement>(
        "input:not([type=hidden]),select,textarea"
      );
      (target ?? panelRef.current)?.focus();
    }, 40);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      window.clearTimeout(t);
      previouslyFocused?.focus?.();
    };
  }, [open]);

  const widths = { sm: "max-w-md", md: "max-w-lg", lg: "max-w-2xl" };
  const Panel = onSubmit ? motion.form : motion.div;

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center p-0 sm:items-center sm:p-4">
          <motion.div
            className="absolute inset-0 bg-overlay backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            aria-hidden
          />
          <Panel
            ref={panelRef as never}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            tabIndex={-1}
            onSubmit={onSubmit as never}
            initial={{ opacity: 0, scale: 0.97, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 6 }}
            transition={{ duration: 0.2, ease: EASE }}
            className={`relative flex max-h-[92vh] w-full ${widths[size]} flex-col rounded-t-2xl border border-line bg-surface shadow-modal outline-none sm:rounded-xl`}
          >
            <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
              <div className="min-w-0">
                {eyebrow && <div className="eyebrow mb-1 text-accent-ink">{eyebrow}</div>}
                <h2 id={titleId} className="text-[17px] font-semibold text-fg">
                  {title}
                </h2>
                {description && (
                  <p className="mt-0.5 text-[13px] text-fg-muted">{description}</p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                className="btn btn-ghost btn-icon btn-sm -mr-1"
                aria-label="Close dialog"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 space-y-3.5 overflow-y-auto px-5 py-4">{children}</div>
            {footer && (
              <div className="flex items-center justify-end gap-2 border-t border-line bg-surface-2/50 px-5 py-3 sm:rounded-b-xl">
                {footer}
              </div>
            )}
          </Panel>
        </div>
      )}
    </AnimatePresence>
  );
}

export function Field({
  label,
  hint,
  children,
  className = "",
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={`block ${className}`}>
      <span className="label">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11.5px] text-fg-subtle">{hint}</span>}
    </label>
  );
}

/* ---------------- Confirm dialog ---------------- */

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Delete",
  onConfirm,
  onCancel,
  busy,
}: {
  open: boolean;
  title: string;
  description?: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  busy?: boolean;
}) {
  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={title}
      size="sm"
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onCancel}>
            Cancel
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className="btn bg-danger text-white hover:opacity-90"
          >
            {confirmLabel}
          </button>
        </>
      }
    >
      <p className="text-[13.5px] text-fg-muted">{description}</p>
    </Modal>
  );
}

/* ---------------- Source mode pill ---------------- */

export function SourceModeBadge({ mode }: { mode: "supabase" | "local-seed" }) {
  return mode === "supabase" ? (
    <Badge tone="success" dot title="Reading and writing Supabase tables">
      Supabase live
    </Badge>
  ) : (
    <Badge
      tone="warning"
      dot
      title="Supabase is not configured: reference data is the verified local dataset and edits are saved in this browser only"
    >
      Local data · browser storage
    </Badge>
  );
}
