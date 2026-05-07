import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { formatDate } from "@/lib/format";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const team = await prisma.team.findFirst({ where: { slug }, include: { game: true } });
  if (!team) return { title: "Équipe introuvable" };
  return {
    title: `${team.name} - ${team.game.name}`,
    description: `Roster, résultats et transferts de l'équipe ${team.name}.`,
  };
}

export default async function TeamPage({ params }: Props) {
  const { slug } = await params;

  const team = await prisma.team.findFirst({
    where: { slug },
    include: {
      game: true,
      rosterEntries: {
        where: { active: true },
        include: { player: true },
      },
      homeMatches: {
        include: { awayTeam: true, tournament: true },
        orderBy: { scheduledAt: "desc" },
        take: 10,
      },
      awayMatches: {
        include: { homeTeam: true, tournament: true },
        orderBy: { scheduledAt: "desc" },
        take: 10,
      },
      transfersIn: {
        include: { player: true, fromTeam: true },
        orderBy: { effectiveAt: "desc" },
        take: 10,
      },
      transfersOut: {
        include: { player: true, toTeam: true },
        orderBy: { effectiveAt: "desc" },
        take: 10,
      },
    },
  });

  if (!team) notFound();

  const allMatches = [
    ...team.homeMatches.map((m) => ({ ...m, opponentTeam: m.awayTeam, isHome: true })),
    ...team.awayMatches.map((m) => ({ ...m, opponentTeam: m.homeTeam, isHome: false })),
  ].sort((a, b) => {
    const aDate = a.scheduledAt?.getTime() ?? 0;
    const bDate = b.scheduledAt?.getTime() ?? 0;
    return bDate - aDate;
  });

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <div className="rounded-3xl border p-6">
        <p className="text-sm opacity-60">{team.game.name}</p>
        <h1 className="mt-2 text-4xl font-bold">{team.name}</h1>
        <div className="mt-3 flex flex-wrap gap-3 text-sm opacity-75">
          {team.country && <span>Pays: {team.country}</span>}
          {team.foundedYear && <span>Fondée en: {team.foundedYear}</span>}
        </div>
        {team.bio && <p className="mt-4 max-w-3xl leading-7 opacity-80">{team.bio}</p>}
        <div className="mt-4">
          <Link href={`/games/${team.game.slug}`} className="text-sm underline opacity-60">Voir {team.game.name}</Link>
        </div>
      </div>

      <section className="mt-10">
        <h2 className="text-2xl font-semibold">Roster actif ({team.rosterEntries.length})</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {team.rosterEntries.length === 0 && <div className="rounded-2xl border p-4 opacity-70">Aucun joueur actif renseigné.</div>}
          {team.rosterEntries.map((entry) => (
            <Link key={entry.id} href={`/players/${entry.player.slug}`} className="rounded-2xl border p-4 hover:bg-neutral-50 transition">
              <p className="font-semibold">{entry.player.nickname}</p>
              <p className="text-sm opacity-70">{entry.player.realName ?? "Nom non renseigné"}</p>
              <p className="text-sm opacity-70">{entry.role ?? entry.player.role ?? "Rôle non renseigné"}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-10">
        <h2 className="text-2xl font-semibold">Matchs récents</h2>
        <div className="mt-4 space-y-3">
          {allMatches.length === 0 && <div className="rounded-2xl border p-4 opacity-70">Aucun match enregistré.</div>}
          {allMatches.slice(0, 10).map((match) => (
            <Link key={match.id} href={`/matches/${match.id}`} className="flex items-center justify-between rounded-2xl border p-4 hover:bg-neutral-50 transition">
              <div>
                <p className="font-medium">{team.name} vs {match.opponentTeam.name}</p>
                <p className="text-sm opacity-60">{match.tournament?.name ?? "Hors tournoi"} · {formatDate(match.scheduledAt)}</p>
              </div>
              <p className="text-sm font-medium">
                {match.isHome ? `${match.homeScore ?? 0} - ${match.awayScore ?? 0}` : `${match.awayScore ?? 0} - ${match.homeScore ?? 0}`}
              </p>
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-10 grid gap-6 xl:grid-cols-2">
        <div>
          <h2 className="text-2xl font-semibold">Arrivées</h2>
          <div className="mt-4 space-y-3">
            {team.transfersIn.length === 0 && <div className="rounded-2xl border p-4 opacity-70">Aucune arrivée.</div>}
            {team.transfersIn.map((t) => (
              <div key={t.id} className="rounded-2xl border p-4">
                <Link href={`/players/${t.player.slug}`} className="font-semibold underline">{t.player.nickname}</Link>
                <p className="mt-1 text-sm opacity-70">Depuis: {t.fromTeam?.name ?? "-"}</p>
                <p className="text-sm opacity-60">{t.effectiveAt ? new Date(t.effectiveAt).toLocaleDateString("fr-FR") : "-"}</p>
              </div>
            ))}
          </div>
        </div>

        <div>
          <h2 className="text-2xl font-semibold">Départs</h2>
          <div className="mt-4 space-y-3">
            {team.transfersOut.length === 0 && <div className="rounded-2xl border p-4 opacity-70">Aucun départ.</div>}
            {team.transfersOut.map((t) => (
              <div key={t.id} className="rounded-2xl border p-4">
                <Link href={`/players/${t.player.slug}`} className="font-semibold underline">{t.player.nickname}</Link>
                <p className="mt-1 text-sm opacity-70">Vers: {t.toTeam?.name ?? "-"}</p>
                <p className="text-sm opacity-60">{t.effectiveAt ? new Date(t.effectiveAt).toLocaleDateString("fr-FR") : "-"}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
