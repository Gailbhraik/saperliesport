import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { formatDate } from "@/lib/format";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const tournaments = await prisma.tournament.findMany({ select: { slug: true } });
  return tournaments.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const tournament = await prisma.tournament.findFirst({ where: { slug }, include: { game: true } });
  if (!tournament) return { title: "Tournoi introuvable" };
  return {
    title: `${tournament.name} - ${tournament.game.name}`,
    description: `Matchs, équipes et résultats du tournoi ${tournament.name}.`,
  };
}

export default async function TournamentPage({ params }: Props) {
  const { slug } = await params;

  const tournament = await prisma.tournament.findFirst({
    where: { slug },
    include: {
      game: true,
      matches: {
        include: { homeTeam: true, awayTeam: true },
        orderBy: [{ scheduledAt: "asc" }],
        take: 100,
      },
    },
  });

  if (!tournament) notFound();

  const liveMatches = tournament.matches.filter((m) => m.status === "live");
  const upcomingMatches = tournament.matches.filter((m) => m.status === "scheduled");
  const completedMatches = [...tournament.matches.filter((m) => m.status === "completed")].sort((a, b) => {
    const aDate = a.endedAt?.getTime() ?? a.scheduledAt?.getTime() ?? 0;
    const bDate = b.endedAt?.getTime() ?? b.scheduledAt?.getTime() ?? 0;
    return bDate - aDate;
  });

  const teamsMap = new Map<string, { id: string; name: string; slug: string; country: string | null }>();
  for (const match of tournament.matches) {
    teamsMap.set(match.homeTeam.id, { id: match.homeTeam.id, name: match.homeTeam.name, slug: match.homeTeam.slug, country: match.homeTeam.country });
    teamsMap.set(match.awayTeam.id, { id: match.awayTeam.id, name: match.awayTeam.name, slug: match.awayTeam.slug, country: match.awayTeam.country });
  }
  const teams = Array.from(teamsMap.values()).sort((a, b) => a.name.localeCompare(b.name));

  return (
    <main className="mx-auto max-w-7xl px-6 py-10">
      <div className="rounded-3xl border p-6">
        <p className="text-sm uppercase tracking-wide opacity-60">{tournament.game.name}</p>
        <h1 className="mt-2 text-4xl font-bold">{tournament.name}</h1>
        <div className="mt-4 flex flex-wrap gap-3 text-sm opacity-75">
          {tournament.tier && <span>Tier: {tournament.tier}</span>}
          {tournament.location && <span>Lieu: {tournament.location}</span>}
          {tournament.prizePool && <span>Prize pool: {tournament.prizePool}</span>}
          <span>Début: {formatDate(tournament.startDate)}</span>
          <span>Fin: {formatDate(tournament.endDate)}</span>
        </div>
        <div className="mt-6 flex gap-3">
          <Link href={`/games/${tournament.game.slug}`} className="rounded-xl border px-4 py-2 text-sm">Retour au jeu</Link>
          <Link href="/transfers" className="rounded-xl border px-4 py-2 text-sm">Transferts</Link>
        </div>
      </div>

      <section className="mt-10">
        <h2 className="text-2xl font-semibold">Live ({liveMatches.length})</h2>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          {liveMatches.length === 0 && <div className="rounded-2xl border p-4 opacity-70">Aucun match live.</div>}
          {liveMatches.map((match) => (
            <Link key={match.id} href={`/matches/${match.id}`} className="rounded-2xl border p-4 hover:bg-neutral-50 transition">
              <p className="text-sm text-red-500">LIVE</p>
              <p className="mt-2 font-medium">{match.homeTeam.name} {match.homeScore ?? 0} - {match.awayScore ?? 0} {match.awayTeam.name}</p>
              <p className="text-sm opacity-70">{match.roundLabel ?? match.format ?? "-"}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-10 grid gap-6 xl:grid-cols-2">
        <div>
          <h2 className="text-2xl font-semibold">À venir ({upcomingMatches.length})</h2>
          <div className="mt-4 space-y-3">
            {upcomingMatches.length === 0 && <div className="rounded-2xl border p-4 opacity-70">Aucun match à venir.</div>}
            {upcomingMatches.map((match) => (
              <Link key={match.id} href={`/matches/${match.id}`} className="rounded-2xl border p-4 hover:bg-neutral-50 transition block">
                <p className="font-medium">{match.homeTeam.name} vs {match.awayTeam.name}</p>
                <p className="text-sm opacity-70">{match.roundLabel ?? "-"} · {formatDate(match.scheduledAt)}</p>
              </Link>
            ))}
          </div>
        </div>

        <div>
          <h2 className="text-2xl font-semibold">Résultats ({completedMatches.length})</h2>
          <div className="mt-4 space-y-3">
            {completedMatches.length === 0 && <div className="rounded-2xl border p-4 opacity-70">Aucun résultat.</div>}
            {completedMatches.slice(0, 12).map((match) => (
              <Link key={match.id} href={`/matches/${match.id}`} className="rounded-2xl border p-4 hover:bg-neutral-50 transition block">
                <p className="font-medium">{match.homeTeam.name} {match.homeScore ?? 0} - {match.awayScore ?? 0} {match.awayTeam.name}</p>
                <p className="text-sm opacity-70">{match.roundLabel ?? "-"} · {formatDate(match.endedAt ?? match.scheduledAt)}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="mt-10">
        <h2 className="text-2xl font-semibold">Équipes ({teams.length})</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {teams.length === 0 && <div className="rounded-2xl border p-4 opacity-70">Aucune équipe.</div>}
          {teams.map((team) => (
            <Link key={team.id} href={`/teams/${team.slug}`} className="rounded-2xl border p-4 hover:bg-neutral-50 transition">
              <p className="font-semibold">{team.name}</p>
              <p className="text-sm opacity-70">{team.country ?? "Pays non renseigné"}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-10">
        <h2 className="text-2xl font-semibold">Tous les matchs ({tournament.matches.length})</h2>
        <div className="mt-4 overflow-x-auto rounded-2xl border">
          <table className="min-w-full text-sm">
            <thead className="border-b bg-neutral-50 text-left">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Round</th>
                <th className="px-4 py-3">Match</th>
                <th className="px-4 py-3">Score</th>
                <th className="px-4 py-3">Statut</th>
              </tr>
            </thead>
            <tbody>
              {tournament.matches.length === 0 && (
                <tr><td colSpan={5} className="px-4 py-6 opacity-70">Aucun match.</td></tr>
              )}
              {tournament.matches.map((match) => (
                <tr key={match.id} className="border-b last:border-b-0">
                  <td className="px-4 py-3">{formatDate(match.scheduledAt)}</td>
                  <td className="px-4 py-3">{match.roundLabel ?? match.format ?? "-"}</td>
                  <td className="px-4 py-3">
                    <Link href={`/matches/${match.id}`} className="underline">{match.homeTeam.name} vs {match.awayTeam.name}</Link>
                  </td>
                  <td className="px-4 py-3">{match.homeScore ?? 0} - {match.awayScore ?? 0}</td>
                  <td className="px-4 py-3 capitalize">{match.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
