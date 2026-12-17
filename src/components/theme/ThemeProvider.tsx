"use client";

import { useEffect } from "react";
import { MotionConfig } from "motion/react";
import { THEME_CHANGE_EVENT, THEME_STORAGE_KEY } from "./theme-config";
import { applyTheme } from "./useTheme";

/**
 * Keeps <html data-theme> in sync with the stored preference, the OS setting
 * (when "system" is chosen) and other open tabs. The initial theme is set by
 * THEME_INIT_SCRIPT before paint, so this never causes a flash.
 */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const sync = () => {
      let pref: "light" | "dark" | "system" = "light";
      try {
        const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
        if (raw === "light" || raw === "dark" || raw === "system") pref = raw;
      } catch {
        // ignore
      }
      applyTheme(pref);
    };
    media.addEventListener("change", sync);
    window.addEventListener("storage", sync);
    window.addEventListener(THEME_CHANGE_EVENT, sync);
    return () => {
      media.removeEventListener("change", sync);
      window.removeEventListener("storage", sync);
      window.removeEventListener(THEME_CHANGE_EVENT, sync);
    };
  }, []);

  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
