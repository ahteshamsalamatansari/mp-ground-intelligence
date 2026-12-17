"use client";

import { useCallback, useSyncExternalStore } from "react";
import {
  DEFAULT_THEME,
  THEME_CHANGE_EVENT,
  THEME_STORAGE_KEY,
  type ResolvedTheme,
  type ThemePreference,
} from "./theme-config";

const DARK_QUERY = "(prefers-color-scheme: dark)";

function readPreference(): ThemePreference {
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (raw === "light" || raw === "dark" || raw === "system") return raw;
  } catch {
    // storage unavailable
  }
  return DEFAULT_THEME;
}

export function resolveTheme(pref: ThemePreference): ResolvedTheme {
  if (pref === "system") {
    return window.matchMedia(DARK_QUERY).matches ? "dark" : "light";
  }
  return pref;
}

/** Applies the theme to <html>, briefly enabling colour transitions. */
export function applyTheme(pref: ThemePreference, animate = true) {
  const root = document.documentElement;
  const next = resolveTheme(pref);
  if (root.getAttribute("data-theme") === next) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (animate && !reduce) {
    root.classList.add("theme-transition");
    window.setTimeout(() => root.classList.remove("theme-transition"), 280);
  }
  root.setAttribute("data-theme", next);
}

function subscribe(onChange: () => void) {
  const media = window.matchMedia(DARK_QUERY);
  window.addEventListener("storage", onChange);
  window.addEventListener(THEME_CHANGE_EVENT, onChange);
  media.addEventListener("change", onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(THEME_CHANGE_EVENT, onChange);
    media.removeEventListener("change", onChange);
  };
}

function getSnapshot(): string {
  const pref = readPreference();
  return `${pref}:${resolveTheme(pref)}`;
}

function getServerSnapshot(): string {
  return `${DEFAULT_THEME}:light`;
}

export function useTheme() {
  const snap = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const [preference, resolved] = snap.split(":") as [
    ThemePreference,
    ResolvedTheme,
  ];

  const setPreference = useCallback((pref: ThemePreference) => {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, pref);
    } catch {
      // ignore
    }
    applyTheme(pref);
    window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
  }, []);

  return { preference, resolvedTheme: resolved, setPreference };
}
