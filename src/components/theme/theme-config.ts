export type ThemePreference = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

export const THEME_STORAGE_KEY = "mpgi-theme";
export const THEME_CHANGE_EVENT = "mpgi-theme-change";
export const DEFAULT_THEME: ThemePreference = "light";

/**
 * Runs synchronously in <head> before first paint so the stored theme is
 * applied without a flash. Kept dependency-free and tiny on purpose.
 */
export const THEME_INIT_SCRIPT = `(function(){try{var p=localStorage.getItem("${THEME_STORAGE_KEY}");if(p!=="light"&&p!=="dark"&&p!=="system")p="${DEFAULT_THEME}";var t=p==="system"?(window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"):p;document.documentElement.setAttribute("data-theme",t);}catch(e){}})();`;
