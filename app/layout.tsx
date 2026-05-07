import type { Metadata } from "next";
import { Geist } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const geist = Geist({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: {
    default: "Saperliesport — Esports Tracker",
    template: "%s | Saperliesport",
  },
  description:
    "Suivi des résultats, équipes, joueurs et transferts pour Rocket League, League of Legends, VALORANT et Counter-Strike.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr">
      <body className={`${geist.className} bg-white text-neutral-900 antialiased`}>
        <header className="sticky top-0 z-50 border-b bg-white/80 backdrop-blur">
          <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
            <Link href="/" className="text-xl font-bold tracking-tight">
              saperliesport
            </Link>

            <div className="flex items-center gap-6 text-sm">
              <Link href="/games/rocket-league" className="opacity-70 hover:opacity-100">Rocket League</Link>
              <Link href="/games/league-of-legends" className="opacity-70 hover:opacity-100">LoL</Link>
              <Link href="/games/valorant" className="opacity-70 hover:opacity-100">VALORANT</Link>
              <Link href="/games/counter-strike" className="opacity-70 hover:opacity-100">CS</Link>
              <Link href="/transfers" className="opacity-70 hover:opacity-100">Transferts</Link>
            </div>
          </nav>
        </header>

        <div className="min-h-screen">{children}</div>

        <footer className="mt-20 border-t px-6 py-8 text-center text-sm opacity-50">
          saperliesport — données via Liquipedia
        </footer>
      </body>
    </html>
  );
}
