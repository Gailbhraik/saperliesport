import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { formatDate, getStatusLabel, getStatusClass } from "@/lib/format";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const match = await prisma.match.findUnique({
    where: { id },
    include: { game: true, homeTeam: true, awayTeam: true },
  });
  if (!match) return { title: "Match introuvable" };
  return {
    title: `${match.homeTeam.name} vs ${match.awayTeam.name} — ${match.game.name}`,
    description: `Score et détails du match ${match.homeTeam.name} vs ${match.awayTeam.name} sur ${match.game.name}.`,
  };
}

export default async function MatchPage({ params }: Props) {
  const { id } = await params;

  const match = await prisma.match.findUnique({
    where: { id },
    include: { game: true, tournament: true, homeTeam: true, awayTeam: true },
  });

  if (!match) notFound();

  const relatedMatches = await prisma.match.findMany({
    where: {
      gameId: match.gameId,
      NOT: { id: match.id },
      OR: [
        { homeTeamId: match.homeTeamId, awayTeamId: match.awayTeamId },
        { homeTeamId: match.awayTeamId, awayTeamId: match.homeTeamId },
        ...(match.tournamentId ? [{ tournamentId: match.tournamentId }] : []),
      ],
    },
    include: { tournament: true, homeTeam: true, awayTeam: true },
    orderBy: [{ scheduledAt: "desc" }],
    take: 8,
  });

  return (
    <main className="mx-auto max-w-7xl px-6 py-10">
      <div className="rounded-3xl border p-6">
        <div className="flex flex-wrap items-center gap-3 text-sm opacity-70">
          <Link href={`/games/${match.game.slug}`} className="underline">{match.game.name}</Link>
          {match.tournament && (<><span>·</span><Link href={`/tournaments/${match.tournament.slug}`} className="underline">{match.tournament.name}</Link></>)}
          <span>·</span>
          <span className={getStatusClass(match.status)}>{getStatusLabel(match.status)}</span>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_auto_1fr] lg:items-center">
          <Link href={`/teams/${match.homeTeam.slug}`} className="rounded-2xl border p-5 text-center hover:bg-neutral-50 transition">
            <p className="text-sm opacity-60">Équipe 1</p>
            <h2 className="mt-2 text-2xl font-bold">{match.homeTeam.name}</h2>
            <p className="text-sm opacity-70 mt-1">{match.homeTeam.country ?? ""}</p>
          </Link>

          <div className="text-center">
            <p className="text-sm uppercase tracking-wide opacity-50">Score</p>
            <div className="mt-2 text-5xl font-bold">{match.homeScore ?? 0} - {match.awayScore ?? 0}</div>
            <p className={`mt-3 text-sm font-medium ${getStatusClass(match.status)}`}>{getStatusLabel(match.status)}</p>
          </div>

          <Link href={`/teams/${match.awayTeam.slug}`} className="rounded-2xl border p-5 text-center hover:bg-neutral-50 transition">
            <p className="text-sm opacity-60">Équipe 2</p>
            <h2 className="mt-2 text-2xl font-bold">{match.awayTeam.name}</h2>
            <p className="text-sm opacity-70 mt-1">{match.awayTeam.country ?? ""}</p>
          </Link>
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border p-4"><p className="text-sm opacity-60">Format</p><p className="mt-1 font-medium">{match.format ?? "-"}</p></div>
          <div className="rounded-2xl border p-4"><p className="text-sm opacity-60">Round</p><p className="mt-1 font-medium">{match.roundLabel ?? "-"}</p></div>
          <div className="rounded-2xl border p-4"><p className="text-sm opacity-60">Planifié</p><p className="mt-1 font-medium">{formatDate(match.scheduledAt)}</p></div>
          <div className="rounded-2xl border p-4"><p className="text-sm opacity-60">Dernière MAJ</p><p className="mt-1 font-medium">{formatDate(match.patchedAt)}</p></div>
        </div>

        <div className="mt-4 flex flex-wrap gap-3">
          {match.streamUrl && (<a href={match.streamUrl} target="_blank" rel="noreferrer" className="rounded-xl border px-4 py-2 text-sm font-medium">Ouvrir le stream</a>)}
          {match.vodUrl && (<a href={match.vodUrl} target="_blank" rel="noreferrer" className="rounded-xl border px-4 py-2 text-sm font-medium">Voir la VOD</a>)}
          <Link href={`/games/${match.game.slug}`} className="rounded-xl border px-4 py-2 text-sm">Retour au jeu</Link>
        </div>
      </div>

      <section className="mt-10">
        <h2 className="text-2xl font-semibold">Matchs liés ({relatedMatches.length})</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {relatedMatches.length === 0 && <div className="rounded-2xl border p-4 opacity-70">Aucun match lié.</div>}
          {relatedMatches.map((item) => (
            <Link key={item.id} href={`/matches/${item.id}`} className="rounded-2xl border p-4 hover:bg-neutral-50 transition">
              <p className="font-medium">{item.homeTeam.name} vs {item.awayTeam.name}</p>
              <p className="text-sm opacity-70">{item.tournament?.name ?? "Hors tournoi"}</p>
              <p className="text-sm opacity-70">{formatDate(item.scheduledAt)}</p>
              <p className={`mt-2 text-sm font-medium ${getStatusClass(item.status)}`}>{getStatusLabel(item.status)}</p>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
