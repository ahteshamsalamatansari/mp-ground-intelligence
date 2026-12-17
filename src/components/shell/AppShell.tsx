"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronRight,
  ChevronsLeft,
  CornerDownLeft,
  Map as MapIcon,
  Menu,
  Plus,
  Search,
  X,
} from "lucide-react";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import {
  ALL_NAV_ITEMS,
  CREATE_ACTIONS,
  CREATE_EVENT,
  NAV_GROUPS,
  SETTINGS_ITEM,
  SIDEBAR_STORAGE_KEY,
  isActivePath,
  type NavItem,
} from "./nav-config";

export interface SearchSeat {
  no: number;
  name: string;
  district: string;
  mla: string;
  party: string;
  reserved: string;
}

export interface SearchDistrict {
  name: string;
  division: string;
}

interface AppShellProps {
  children: React.ReactNode;
  seats: SearchSeat[];
  districts: SearchDistrict[];
}

export function districtSlug(name: string) {
  return encodeURIComponent(name);
}

/* ------------------------------------------------------------------ */

function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className="group flex min-w-0 items-center gap-2.5" aria-label="MP Ground Intelligence home">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent text-[12px] font-extrabold tracking-tight text-accent-fg">
        MP
      </span>
      {!compact && (
        <span className="nav-label min-w-0 leading-tight">
          <span className="block truncate text-[14px] font-bold text-white">Ground Intelligence</span>
          <span className="block truncate text-[11px] text-sidebar-muted">Madhya Pradesh research desk</span>
        </span>
      )}
    </Link>
  );
}

function NavLinkItem({
  item,
  active,
  onNavigate,
}: {
  item: NavItem;
  active: boolean;
  onNavigate?: () => void;
}) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={`nav-link group relative flex h-9 items-center gap-3 rounded-lg px-2.5 text-[13px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-accent ${
        active ? "text-white" : "text-sidebar-muted hover:bg-sidebar-hover hover:text-sidebar-fg"
      }`}
    >
      {active && (
        <motion.span
          layoutId="sidebar-active"
          transition={{ type: "spring", stiffness: 480, damping: 40 }}
          className="absolute inset-0 rounded-lg bg-sidebar-active"
        >
          <span className="absolute left-0 top-1/2 h-4 w-[3px] -translate-y-1/2 rounded-r-full bg-accent" />
        </motion.span>
      )}
      <Icon
        className={`relative z-10 h-[18px] w-[18px] shrink-0 ${active ? "text-accent" : ""}`}
        strokeWidth={1.9}
      />
      <span className="nav-label relative z-10 truncate">{item.label}</span>
      <span role="tooltip" className="nav-tip">
        {item.label}
      </span>
    </Link>
  );
}

function NavList({ pathname, onNavigate }: { pathname: string | null; onNavigate?: () => void }) {
  return (
    <nav aria-label="Primary" className="flex-1 space-y-5 overflow-y-auto overflow-x-hidden px-3 py-4">
      {NAV_GROUPS.map((group) => (
        <div key={group.label}>
          <div className="nav-label mb-1.5 px-2.5 text-[10.5px] font-semibold uppercase tracking-[0.09em] text-sidebar-muted/80">
            {group.label}
          </div>
          <div className="nav-group-rule mx-2.5 mb-2 hidden h-px bg-sidebar-border" />
          <ul className="space-y-0.5">
            {group.items.map((item) => (
              <li key={item.href}>
                <NavLinkItem
                  item={item}
                  active={pathname ? isActivePath(pathname, item.href) : false}
                  onNavigate={onNavigate}
                />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function ActiveNavList({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return <NavList pathname={pathname} onNavigate={onNavigate} />;
}

function ActiveSettingsLink({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <NavLinkItem
      item={SETTINGS_ITEM}
      active={isActivePath(pathname, SETTINGS_ITEM.href)}
      onNavigate={onNavigate}
    />
  );
}

function SidebarBody({
  onNavigate,
  onToggleCollapse,
  mobile = false,
}: {
  onNavigate?: () => void;
  onToggleCollapse?: () => void;
  mobile?: boolean;
}) {
  return (
    <div className="flex h-full flex-col bg-sidebar">
      <div className="flex h-14 items-center justify-between gap-2 border-b border-sidebar-border px-4">
        <BrandMark />
        {mobile && (
          <button
            type="button"
            onClick={onNavigate}
            className="rounded-md p-1.5 text-sidebar-muted hover:bg-sidebar-hover hover:text-white"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <Suspense fallback={<NavList pathname={null} />}>
        <ActiveNavList onNavigate={onNavigate} />
      </Suspense>

      <div className="space-y-1 border-t border-sidebar-border px-3 py-3">
        <Suspense fallback={<NavLinkItem item={SETTINGS_ITEM} active={false} />}>
          <ActiveSettingsLink onNavigate={onNavigate} />
        </Suspense>
        {!mobile && (
          <button
            type="button"
            onClick={onToggleCollapse}
            className="nav-link group relative flex h-9 w-full items-center gap-3 rounded-lg px-2.5 text-[13px] font-medium text-sidebar-muted transition-colors hover:bg-sidebar-hover hover:text-sidebar-fg"
            aria-label="Toggle sidebar"
          >
            <ChevronsLeft className="collapse-icon h-[18px] w-[18px] shrink-0 transition-transform duration-200" strokeWidth={1.9} />
            <span className="nav-label">Collapse</span>
            <span role="tooltip" className="nav-tip">
              Expand sidebar
            </span>
          </button>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function Breadcrumbs() {
  const pathname = usePathname();
  const crumbs = useMemo(() => {
    const parts = pathname.split("/").filter(Boolean);
    const list: Array<{ href: string; label: string }> = [{ href: "/", label: "Overview" }];
    if (parts.length === 0) return list;
    const root = ALL_NAV_ITEMS.find((n) => n.href === `/${parts[0]}`);
    list.push({ href: `/${parts[0]}`, label: root?.label ?? parts[0] });
    if (parts[1]) {
      const raw = decodeURIComponent(parts[1]);
      list.push({
        href: pathname,
        label: parts[0] === "constituencies" ? `AC ${raw}` : raw,
      });
    }
    return list;
  }, [pathname]);

  return (
    <nav aria-label="Breadcrumb" className="min-w-0">
      <ol className="flex min-w-0 items-center gap-1 text-[13px]">
        {crumbs.map((c, i) => {
          const last = i === crumbs.length - 1;
          return (
            <li key={c.href + i} className={`flex min-w-0 items-center gap-1 ${i < crumbs.length - 2 ? "hidden sm:flex" : ""}`}>
              {i > 0 && <ChevronRight className="h-3.5 w-3.5 shrink-0 text-fg-subtle" />}
              {last ? (
                <span aria-current="page" className="truncate font-semibold text-fg">
                  {c.label}
                </span>
              ) : (
                <Link href={c.href} className="truncate text-fg-muted transition-colors hover:text-fg">
                  {c.label}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/* ------------------------------------------------------------------ */

type SearchResult =
  | { kind: "page"; key: string; label: string; sub: string; href: string }
  | { kind: "seat"; key: string; label: string; sub: string; href: string; no: number }
  | { kind: "district"; key: string; label: string; sub: string; href: string };

function CommandSearch({
  open,
  onClose,
  seats,
  districts,
}: {
  open: boolean;
  onClose: () => void;
  seats: SearchSeat[];
  districts: SearchDistrict[];
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const results = useMemo<SearchResult[]>(() => {
    const q = query.trim().toLowerCase();
    const pages: SearchResult[] = ALL_NAV_ITEMS.filter(
      (n) => !q || n.label.toLowerCase().includes(q)
    ).map((n) => ({ kind: "page", key: `p-${n.href}`, label: n.label, sub: "Go to page", href: n.href }));
    if (!q) return pages;
    const seatHits: SearchResult[] = seats
      .filter(
        (s) =>
          String(s.no) === q ||
          s.name.toLowerCase().includes(q) ||
          s.district.toLowerCase().includes(q) ||
          s.mla.toLowerCase().includes(q)
      )
      .slice(0, 8)
      .map((s) => ({
        kind: "seat",
        key: `s-${s.no}`,
        no: s.no,
        label: s.name,
        sub: `AC ${s.no} · ${s.district} · ${s.mla} (${s.party})`,
        href: `/constituencies/${s.no}`,
      }));
    const districtHits: SearchResult[] = districts
      .filter((d) => d.name.toLowerCase().includes(q))
      .slice(0, 4)
      .map((d) => ({
        kind: "district",
        key: `d-${d.name}`,
        label: d.name,
        sub: `District · ${d.division} division`,
        href: `/districts?d=${encodeURIComponent(d.name)}`,
      }));
    return [...seatHits, ...districtHits, ...pages.slice(0, 4)];
  }, [query, seats, districts]);

  const go = useCallback(
    (r: SearchResult | undefined) => {
      if (!r) return;
      onClose();
      setQuery("");
      router.push(r.href);
    },
    [onClose, router]
  );

  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => inputRef.current?.focus(), 30);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  const safeCursor = Math.min(cursor, Math.max(0, results.length - 1));

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[70] flex items-start justify-center px-4 pt-[12vh]">
          <motion.div
            className="absolute inset-0 bg-overlay backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={onClose}
            aria-hidden
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Search"
            initial={{ opacity: 0, scale: 0.97, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: -4 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="relative w-full max-w-xl overflow-hidden rounded-xl border border-line bg-surface shadow-modal"
          >
            <div className="flex items-center gap-3 border-b border-line px-4">
              <Search className="h-4 w-4 shrink-0 text-fg-subtle" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setCursor(0);
                }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    setCursor((c) => Math.min(results.length - 1, c + 1));
                  } else if (e.key === "ArrowUp") {
                    e.preventDefault();
                    setCursor((c) => Math.max(0, c - 1));
                  } else if (e.key === "Enter") {
                    e.preventDefault();
                    go(results[safeCursor]);
                  }
                }}
                placeholder="Search seats by name or number, MLAs, districts, pages…"
                aria-label="Search seats, MLAs, districts and pages"
                role="combobox"
                aria-expanded="true"
                aria-controls="command-results"
                aria-activedescendant={results[safeCursor]?.key}
                className="h-12 flex-1 bg-transparent text-[14px] text-fg outline-none placeholder:text-fg-subtle"
              />
              <kbd className="hidden rounded border border-line px-1.5 py-0.5 text-[10px] font-medium text-fg-subtle sm:block">
                ESC
              </kbd>
            </div>
            <ul id="command-results" role="listbox" className="max-h-[50vh] overflow-y-auto p-1.5">
              {results.length === 0 && (
                <li className="px-3 py-8 text-center text-[13px] text-fg-muted">
                  No matches for “{query}”.
                </li>
              )}
              {results.map((r, i) => (
                <li key={r.key} id={r.key} role="option" aria-selected={i === safeCursor}>
                  <button
                    type="button"
                    onMouseEnter={() => setCursor(i)}
                    onClick={() => go(r)}
                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left ${
                      i === safeCursor ? "bg-surface-2" : ""
                    }`}
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-line bg-surface text-[11px] font-bold text-fg-muted tabular">
                      {r.kind === "seat" ? r.no : r.kind === "district" ? <MapIcon className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13.5px] font-medium text-fg">{r.label}</span>
                      <span className="block truncate text-[12px] text-fg-muted">{r.sub}</span>
                    </span>
                    {i === safeCursor && <CornerDownLeft className="h-3.5 w-3.5 text-fg-subtle" />}
                  </button>
                </li>
              ))}
            </ul>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

/* ------------------------------------------------------------------ */

function QuickCreate() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="btn btn-primary"
      >
        <Plus className="h-4 w-4" strokeWidth={2.4} />
        <span className="hidden sm:inline">New</span>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, scale: 0.96, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -2 }}
            transition={{ duration: 0.14, ease: "easeOut" }}
            style={{ transformOrigin: "top right" }}
            className="absolute right-0 top-11 z-50 w-56 rounded-lg border border-line bg-surface p-1 shadow-pop"
          >
            <div className="px-2.5 pb-1 pt-1.5 text-[11px] font-semibold uppercase tracking-wide text-fg-subtle">
              Create
            </div>
            {CREATE_ACTIONS.map((a) => {
              const Icon = a.icon;
              return (
                <button
                  key={a.entity}
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setOpen(false);
                    if (window.location.pathname === a.href) {
                      window.dispatchEvent(new CustomEvent(CREATE_EVENT, { detail: a.entity }));
                    } else {
                      router.push(`${a.href}?new=1`);
                    }
                  }}
                  className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] text-fg-muted transition-colors hover:bg-surface-2 hover:text-fg"
                >
                  <Icon className="h-4 w-4" />
                  {a.label}
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ------------------------------------------------------------------ */

export function AppShell({ children, seats, districts }: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const toggleCollapse = useCallback(() => {
    const root = document.documentElement;
    const collapsed = root.getAttribute("data-sidebar") === "collapsed";
    if (collapsed) {
      root.removeAttribute("data-sidebar");
      window.localStorage.setItem(SIDEBAR_STORAGE_KEY, "expanded");
    } else {
      root.setAttribute("data-sidebar", "collapsed");
      window.localStorage.setItem(SIDEBAR_STORAGE_KEY, "collapsed");
    }
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((o) => !o);
      }
      if ((e.metaKey || e.ctrlKey) && e.key === "\\") {
        e.preventDefault();
        toggleCollapse();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [toggleCollapse]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  const closeSearch = useCallback(() => setSearchOpen(false), []);

  return (
    <div className="flex min-h-screen bg-canvas text-fg">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:rounded-md focus:bg-surface focus:px-3 focus:py-2 focus:text-fg focus:shadow-pop"
      >
        Skip to content
      </a>

      {/* Desktop sidebar */}
      <aside className="app-sidebar sticky top-0 hidden h-screen shrink-0 lg:block">
        <SidebarBody onToggleCollapse={toggleCollapse} />
      </aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              className="absolute inset-0 bg-overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setMobileOpen(false)}
              aria-hidden
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Navigation"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="mobile-sidebar relative h-full w-[272px] shadow-modal"
            >
              <SidebarBody mobile onNavigate={() => setMobileOpen(false)} />
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="app-header sticky top-0 z-40 flex h-14 items-center gap-3 border-b border-line bg-canvas/85 px-4 backdrop-blur-md lg:px-6">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="btn btn-ghost btn-icon lg:hidden"
            aria-label="Open navigation"
          >
            <Menu className="h-[18px] w-[18px]" />
          </button>

          <div className="min-w-0 flex-1">
            <Suspense fallback={<span className="text-[13px] text-fg-muted">MP Ground Intelligence</span>}>
              <Breadcrumbs />
            </Suspense>
          </div>

          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="hidden h-9 w-64 items-center gap-2 rounded-lg border border-line bg-surface px-3 text-[13px] text-fg-subtle transition-colors hover:border-line-strong md:flex xl:w-80"
            aria-label="Open search"
          >
            <Search className="h-4 w-4" />
            <span className="flex-1 text-left">Search seats, MLAs, districts…</span>
            <kbd className="rounded border border-line bg-surface-2 px-1.5 text-[10.5px] font-medium text-fg-muted">
              Ctrl K
            </kbd>
          </button>
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="btn btn-ghost btn-icon md:hidden"
            aria-label="Open search"
          >
            <Search className="h-[18px] w-[18px]" />
          </button>

          <QuickCreate />
          <ThemeToggle />
        </header>

        <main id="main-content" className="flex-1 px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
          <div className="mx-auto w-full max-w-[1440px] has-[[data-fullbleed]]:max-w-none">{children}</div>
        </main>
      </div>

      <CommandSearch open={searchOpen} onClose={closeSearch} seats={seats} districts={districts} />
    </div>
  );
}
