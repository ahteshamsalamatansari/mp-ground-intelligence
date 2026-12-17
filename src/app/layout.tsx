import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import constituenciesJson from "@/data/constituencies.json";
import districtsJson from "@/data/districts.json";
import { AppShell, type SearchDistrict, type SearchSeat } from "@/components/shell/AppShell";
import { SIDEBAR_INIT_SCRIPT } from "@/components/shell/nav-config";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import { THEME_INIT_SCRIPT } from "@/components/theme/theme-config";
import type { Constituency, District } from "@/types/mp-intel";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "MP Ground Intelligence — Madhya Pradesh research workspace",
  description:
    "Ground-level political, civic and story research across Madhya Pradesh's 230 Vidhan Sabha constituencies, 55 districts and 29 Lok Sabha seats.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f8fa" },
    { media: "(prefers-color-scheme: dark)", color: "#111827" },
  ],
};

// Slim, static search index for the global command search (reference data).
const SEARCH_SEATS: SearchSeat[] = (constituenciesJson as Constituency[]).map((c) => ({
  no: c.no,
  name: c.name,
  district: c.primary_district,
  mla: c.current_mla,
  party: c.current_party,
  reserved: c.reserved_for,
}));
const SEARCH_DISTRICTS: SearchDistrict[] = (districtsJson as District[]).map((d) => ({
  name: d.name,
  division: d.division,
}));

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-theme="light"
      suppressHydrationWarning
      className={`${jakarta.variable} ${jetbrainsMono.variable} h-full`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT + SIDEBAR_INIT_SCRIPT }} />
      </head>
      <body className="min-h-full bg-canvas text-fg antialiased">
        <ThemeProvider>
          <AppShell seats={SEARCH_SEATS} districts={SEARCH_DISTRICTS}>
            {children}
          </AppShell>
        </ThemeProvider>
      </body>
    </html>
  );
}
