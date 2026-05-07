import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { formatDate } from "@/lib/format";

type Props = { params: Promise<{ game: string }> };

export async function generateStaticParams() {
  const games = await prisma.game.findMany({ select: { slug: true } });
  return games.map((g) => ({ game: g.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { game } = await params;
  const item = await prisma.game.findUnique({ where: { slug: game }, select: { name: true } });
  if (!item) return { title: "Jeu introuvable" };
  return {
    title: `${item.name} - Résultats, Équipes & Transferts`,
    description: `Matchs live, équipes, joueurs et transferts pour ${item.name}.`,
  };
}

export default async function GamePage({ params }: Props) {
  const { game } = await params;
  const gameItem = await prisma.game.findUnique({ where: { slug: game }, select: { id: true, name: true, slug: true, shortName: true } });
  if (!gameItem) notFound();

  const now = new Date();

  const [liveMatches, upcomingMatches, latestResults, teams, transfers] = await Promise.all([
    prisma.match.findMany({
      where: { gameId: gameItem.id, status: "live" },
      include: { tournament: true, homeTeam: true, awayTeam: true },
      orderBy: [{ scheduledAt: "asc" }],
      take: 12,
    }),
    prisma.match.findMany({
      where: { gameId: gameItem.id, status: "scheduled", scheduledAt: { gte: now } },
      include: { tournament: true, homeTeam: true, awayTeam: true },
      orderBy: [{ scheduledAt: "asc" }],
      take: 12,
    }),
    prisma.match.findMany({
      where: { gameId: gameItem.id, status: "completed" },
      include: { tournament: true, homeTeam: true, awayTeam: true },
      orderBy: [{ endedAt: "desc" }, { scheduledAt: "desc" }],
      take: 12,
    }),
    prisma.team.findMany({
      where: { gameId: gameItem.id },
      include: { _count: { select: { rosterEntries: true, homeMatches: true, awayMatches: true } } },
      orderBy: { name: "asc" },
      take: 18,
    }),
    prisma.transfer.findMany({
      where: { gameId: gameItem.id },
      include: { player: true, fromTeam: true, toTeam: true },
      orderBy: [{ effectiveAt: "desc" }],
      take: 15,
    }),
  ]);

  return (
    <main className="mx-auto max-w-7xl px-6 py-10">
      <div className="rounded-3xl border p-6">
        <p className="text-sm uppercase tracking-wide opacity-60">Jeu</p>
        <h1 className="mt-2 text-4xl font-bold">{gameItem.name}</h1>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/" className="rounded-xl border px-4 py-2 text-sm">Accueil</Link>
          <Link href="/transfers" className="rounded-xl border px-4 py-2 text-sm">Transferts</Link>
        </div>
      </div>

      <section className="mt-10">
        <h2 className="text-2xl font-semibold">Matchs live ({liveMatches.length})</h2>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          {liveMatches.length === 0 && <div className="rounded-2xl border p-4 opacity-70">Aucun match live.</div>}
          {liveMatches.map((match) => (
            <Link key={match.id} href={`/matches/${match.id}`} className="rounded-2xl border p-4 hover:bg-neutral-50 transition">
              <p className="text-sm text-red-500">LIVE</p>
              <p className="mt-2 font-medium">{match.homeTeam.name} {match.homeScore ?? 0} - {match.awayScore ?? 0} {match.awayTeam.name}</p>
              <p className="mt-1 text-sm opacity-70">{match.tournament?.name ?? "Hors tournoi"} · {formatDate(match.scheduledAt)}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-10 grid gap-6 xl:grid-cols-2">
        <div>
          <h2 className="text-2xl font-semibold">À venir ({upcomingMatches.length})</h2>
          <div className="mt-4 space-y-3">
            {upcomingMatches.length === 0 && <div className="rounded-2xl border p-4 opacity-70">Aucun match programmé.</div>}
            {upcomingMatches.map((match) => (
              <Link key={match.id} href={`/matches/${match.id}`} className="rounded-2xl border p-4 hover:bg-neutral-50 transition block">
                <p className="font-medium">{match.homeTeam.name} vs {match.awayTeam.name}</p>
                <p className="text-sm opacity-70">{match.tournament?.name ?? "Hors tournoi"} · {formatDate(match.scheduledAt)}</p>
              </Link>
            ))}
          </div>
        </div>

        <div>
          <h2 className="text-2xl font-semibold">Résultats ({latestResults.length})</h2>
          <div className="mt-4 space-y-3">
            {latestResults.length === 0 && <div className="rounded-2xl border p-4 opacity-70">Aucun résultat.</div>}
            {latestResults.map((match) => (
              <Link key={match.id} href={`/matches/${match.id}`} className="rounded-2xl border p-4 hover:bg-neutral-50 transition block">
                <p className="font-medium">{match.homeTeam.name} {match.homeScore ?? 0} - {match.awayScore ?? 0} {match.awayTeam.name}</p>
                <p className="text-sm opacity-70">{match.tournament?.name ?? "Hors tournoi"} · {formatDate(match.endedAt ?? match.scheduledAt)}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="mt-10">
        <h2 className="text-2xl font-semibold">Équipes ({teams.length})</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {teams.map((team) => (
            <Link key={team.id} href={`/teams/${team.slug}`} className="rounded-2xl border p-4 hover:bg-neutral-50 transition">
              <p className="font-semibold">{team.name}</p>
              <p className="text-sm opacity-70">Pays: {team.country ?? "Non renseigné"}</p>
              <p className="text-sm opacity-70">Roster: {team._count.rosterEntries} · Matchs: {team._count.homeMatches + team._count.awayMatches}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-10">
        <h2 className="text-2xl font-semibold">Derniers transferts ({transfers.length})</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {transfers.length === 0 && <div className="rounded-2xl border p-4 opacity-70">Aucun transfert.</div>}
          {transfers.map((transfer) => (
            <div key={transfer.id} className="rounded-2xl border p-4">
              <Link href={`/players/${transfer.player.slug}`} className="font-semibold underline">{transfer.player.nickname}</Link>
              <p className="mt-1 text-sm opacity-80">{transfer.fromTeam?.name ?? "-"} → {transfer.toTeam?.name ?? "-"}</p>
              <p className="text-sm opacity-60">{transfer.type ?? "Type inconnu"} · {transfer.effectiveAt ? new Date(transfer.effectiveAt).toLocaleDateString("fr-FR") : "-"}</p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
