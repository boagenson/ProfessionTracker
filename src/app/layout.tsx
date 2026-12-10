import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import Link from "next/link";
import "./globals.css";

// Fonts are bundled (Latin subset, variable weight; SIL OFL, licences beside
// the files) so builds never depend on downloading them from Google Fonts.
const cinzel = localFont({
  src: "./fonts/cinzel-latin-wght-normal.woff2",
  variable: "--font-cinzel",
  weight: "400 900",
  display: "swap",
});

const inter = localFont({
  src: "./fonts/inter-latin-wght-normal.woff2",
  variable: "--font-inter",
  weight: "100 900",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Forever Professions — WoW: Forever Profession Guides",
    template: "%s — Forever Professions",
  },
  description:
    "Up-to-date profession leveling guides for World of Warcraft: Forever — cheapest 1–300 routes, Forever-new recipes, trainer locations, and shopping lists.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${cinzel.variable} ${inter.variable}`}>
      <body className="min-h-screen antialiased">
        <header className="sticky top-0 z-50 bg-night-950/75 shadow-[0_1px_0_0_rgba(201,162,39,0.18),0_8px_24px_-16px_rgba(0,0,0,0.9)] backdrop-blur-md">
          <nav className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-1 px-4 py-3.5">
            <Link
              href="/"
              className="heading-display text-lg font-bold tracking-wide text-gold-gradient"
            >
              Forever Professions
            </Link>
            <div className="ml-auto flex items-center gap-6 text-sm text-ink-muted">
              <Link href="/professions/" className="transition-colors hover:text-gold-300">
                Professions
              </Link>
              <Link href="/track/" className="transition-colors hover:text-gold-300">
                Tracker
              </Link>
              <Link href="/about/" className="transition-colors hover:text-gold-300">
                About
              </Link>
            </div>
          </nav>
        </header>
        <main className="mx-auto max-w-5xl px-4 py-10">{children}</main>
        <footer className="mt-16 py-8">
          <div className="mx-auto mb-6 max-w-5xl px-4">
            <div className="ornament" aria-hidden>❖</div>
          </div>
          <div className="mx-auto max-w-5xl space-y-2 px-4 text-xs text-ink-muted">
            <p className="heading-display text-sm text-gold-400/80">Forever Professions</p>
            <p>
              A fan-made guide site for World of Warcraft: Forever (patch 1.60). Not affiliated
              with or endorsed by Blizzard Entertainment. World of Warcraft is a trademark of
              Blizzard Entertainment, Inc.
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
