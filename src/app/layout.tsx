import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Syne } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const syne = Syne({
  variable: "--font-syne",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "MP Ground Intelligence — 230 Vidhan Sabha Research Ops",
  description:
    "Ground-level political, civic, and story intelligence platform across Madhya Pradesh's 230 Vidhan Sabha constituencies, 55 districts, and 29 Lok Sabha seats.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${syne.variable} ${jetbrainsMono.variable} h-full dark`}
    >
      <body className="min-h-full bg-[#0d0d0d] text-white antialiased selection:bg-[#ff8800]/30 selection:text-white">
        {children}
      </body>
    </html>
  );
}
