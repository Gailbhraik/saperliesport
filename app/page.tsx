import { prisma } from "@/lib/prisma";
import Link from "next/link";

const GAMES = [
  { slug: "rocket-league", name: "Rocket League", shortName: "RL", color: "bg-blue-600" },
  { slug: "league-of-legends", name: "League of Legends", shortName: "LoL", color: "bg-sky-500" },
  { slug: "valorant", name: "VALORANT", shortName: "VCT", color: "bg-red-500" },
  { slug: "counter-strike", name: "Counter-Strike", shortName: "CS", color: "bg-yellow-500" },
];

export default async function HomePage() {
  const [liveMatches, upcomingMatches, latestResults, latestTransfers] =
    await Promise.all([
      prisma.match.findMany({
        where: { status: "live" },
        include: { game: true, tournament: true, homeTeam: true, awayTeam: true },
        orderBy: { scheduledAt: "asc" },
        take: 12,
      }),
      prisma.match.findMany({
        where: { status: "scheduled", scheduledAt: { gte: new Date() } },
        include: { game: true, tournament: true, homeTeam: true, awayTeam: true },
        orderBy: { scheduledAt: "asc" },
        take: 8,
      }),
      prisma.match.findMany({
        where: { status: "completed" },
        include: { game: true, tournament: true, homeTeam: true, awayTeam: true },
        orderBy: [{ endedAt: "desc" }, { scheduledAt: "desc" }],
        take: 8,
      }),
      prisma.transfer.findMany({
        include: { game: true, player: true, fromTeam: true, toTeam: true },
        orderBy: [{ effectiveAt: "desc" }, { id: "desc" }],
        take: 12,
      }),
    ]);

  return (
    <main className="mx-auto max-w-7xl px-6 py-10">
      <div className="rounded-3xl border p-8">
        <h1 className="text-4xl font-bold">Esports Tracker</h1>
        <p className="mt-3 max-w-2xl opacity-75">
          Résultats, équipes, joueurs et transferts pour Rocket League, LoL, VALORANT et Counter-Strike.
        </p>

        <div className="mt-6 flex flex-wrap gap-2">
          {GAMES.map((game) => (
            <Link
              key={game.slug}
              href={`/games/${game.slug}`}
              className="rounded-xl border px-4 py-2 text-sm font-medium hover:bg-neutral-50 transition"
            >
              {game.name}
            </Link>
          ))}
        </div>
      </div>

      <section className="mt-10">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-semibold">Matchs live</h2>
          <span className="text-sm opacity-60">{liveMatches.length}</span>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {liveMatches.length === 0 && (
            <div className="rounded-2xl border p-4 opacity-70">
              Aucun match live en ce moment.
            </div>
          )}

          {liveMatches.map((match) => (
            <Link
              key={match.id}
              href={`/matches/${match.id}`}
              className="rounded-2xl border p-5 transition hover:bg-neutral-50"
            >
              <div className="flex items-center gap-2">
                <span className="text-xs text-red-500 font-medium">LIVE</span>
                <span className="text-xs opacity-60">{match.game.shortName ?? match.game.name}</span>
              </div>
              <p className="mt-3 font-semibold">
                {match.homeTeam.name} {match.homeScore ?? 0} - {match.awayScore ?? 0} {match.awayTeam.name}
              </p>
              <p className="mt-1 text-sm opacity-60">
                {match.tournament?.name ?? "Hors tournoi"}
              </p>
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-10 grid gap-6 xl:grid-cols-2">
        <div>
          <h2 className="text-2xl font-semibold">À venir</h2>
          <div className="mt-4 space-y-3">
            {upcomingMatches.length === 0 && (
              <div className="rounded-2xl border p-4 opacity-70">Aucun match à venir.</div>
            )}
            {upcomingMatches.map((match) => (
              <Link key={match.id} href={`/matches/${match.id}`} className="flex items-center justify-between rounded-2xl border p-4 hover:bg-neutral-50 transition">
                <div>
                  <p className="font-medium">{match.homeTeam.name} vs {match.awayTeam.name}</p>
                  <p className="text-sm opacity-60">{match.game.shortName ?? match.game.name} · {match.tournament?.name ?? "Hors tournoi"}</p>
                </div>
                <p className="text-sm opacity-60">
                  {match.scheduledAt ? new Date(match.scheduledAt).toLocaleDateString("fr-FR") : "-"}
                </p>
              </Link>
            ))}
          </div>
        </div>

        <div>
          <h2 className="text-2xl font-semibold">Derniers résultats</h2>
          <div className="mt-4 space-y-3">
            {latestResults.length === 0 && (
              <div className="rounded-2xl border p-4 opacity-70">Aucun résultat disponible.</div>
            )}
            {latestResults.map((match) => (
              <Link key={match.id} href={`/matches/${match.id}`} className="flex items-center justify-between rounded-2xl border p-4 hover:bg-neutral-50 transition">
                <div>
                  <p className="font-medium">{match.homeTeam.name} {match.homeScore ?? 0} - {match.awayScore ?? 0} {match.awayTeam.name}</p>
                  <p className="text-sm opacity-60">{match.game.shortName ?? match.game.name} · {match.tournament?.name ?? "Hors tournoi"}</p>
                </div>
                <span className="text-sm text-green-600">Terminé</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="mt-10">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-semibold">Derniers transferts</h2>
          <Link href="/transfers" className="text-sm underline opacity-60">Voir tout</Link>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {latestTransfers.length === 0 && (
            <div className="rounded-2xl border p-4 opacity-70">Aucun transfert disponible.</div>
          )}

          {latestTransfers.map((transfer) => (
            <div key={transfer.id} className="rounded-2xl border p-4">
              <p className="text-xs opacity-60">{transfer.game.name}</p>
              <p className="mt-2 font-semibold">
                <Link href={`/players/${transfer.player.slug}`} className="underline">
                  {transfer.player.nickname}
                </Link>
              </p>
              <p className="mt-1 text-sm opacity-80">
                {transfer.fromTeam ? transfer.fromTeam.name : "-"} → {transfer.toTeam ? transfer.toTeam.name : "-"}
              </p>
              <p className="mt-1 text-xs opacity-60">
                {transfer.effectiveAt ? new Date(transfer.effectiveAt).toLocaleDateString("fr-FR") : "Date inconnue"}
              </p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
