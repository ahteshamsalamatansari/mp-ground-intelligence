import {
  AlertTriangle,
  Archive,
  BarChart3,
  Clapperboard,
  Compass,
  History,
  Landmark,
  LayoutDashboard,
  Map,
  MapPin,
  Route,
  Settings,
  Sparkles,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    label: "Workspace",
    items: [
      { href: "/", label: "Overview", icon: LayoutDashboard },
      { href: "/constituencies", label: "Constituencies", icon: Compass },
      { href: "/districts", label: "Districts", icon: Map },
      { href: "/administration", label: "Who's Who", icon: Landmark },
      { href: "/history", label: "History", icon: History },
    ],
  },
  {
    label: "Research",
    items: [
      { href: "/issues", label: "Issues Tracker", icon: AlertTriangle },
      { href: "/stories", label: "Story Finder", icon: Sparkles },
      { href: "/evidence", label: "Evidence Vault", icon: Archive },
    ],
  },
  {
    label: "Production",
    items: [
      { href: "/visits", label: "Ground Visits", icon: MapPin },
      { href: "/travel", label: "Travel Plan", icon: Route },
      { href: "/pipeline", label: "Episode Pipeline", icon: Clapperboard },
      { href: "/reports", label: "Reports & Analytics", icon: BarChart3 },
    ],
  },
];

export const SETTINGS_ITEM: NavItem = {
  href: "/settings",
  label: "Settings",
  icon: Settings,
};

export const ALL_NAV_ITEMS: NavItem[] = [
  ...NAV_GROUPS.flatMap((g) => g.items),
  SETTINGS_ITEM,
];

export function isActivePath(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

export type CreateEntity = "issues" | "stories" | "visits" | "evidence" | "episodes";

export const CREATE_ACTIONS: Array<{
  entity: CreateEntity;
  label: string;
  href: string;
  icon: LucideIcon;
}> = [
  { entity: "issues", label: "New issue", href: "/issues", icon: AlertTriangle },
  { entity: "stories", label: "New story lead", href: "/stories", icon: Sparkles },
  { entity: "visits", label: "Schedule ground visit", href: "/visits", icon: MapPin },
  { entity: "evidence", label: "Add evidence", href: "/evidence", icon: Archive },
  { entity: "episodes", label: "Create episode", href: "/pipeline", icon: Clapperboard },
];

export const CREATE_EVENT = "mpgi-create-intent";
export const SIDEBAR_STORAGE_KEY = "mpgi-sidebar";
export const SIDEBAR_INIT_SCRIPT = `(function(){try{if(localStorage.getItem("${SIDEBAR_STORAGE_KEY}")==="collapsed")document.documentElement.setAttribute("data-sidebar","collapsed");}catch(e){}})();`;
