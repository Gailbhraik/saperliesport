import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const player = await prisma.player.findFirst({ where: { slug }, include: { game: true } });
  if (!player) return { title: "Joueur introuvable" };
  return {
    title: `${player.nickname} - ${player.game.name}`,
    description: `Profil, équipe et transferts de ${player.nickname} sur ${player.game.name}.`,
  };
}

export default async function PlayerPage({ params }: Props) {
  const { slug } = await params;

  const player = await prisma.player.findFirst({
    where: { slug },
    include: {
      game: true,
      rosterEntries: {
        include: { team: true },
        orderBy: { startDate: "desc" },
      },
      transfers: {
        include: { fromTeam: true, toTeam: true },
        orderBy: { effectiveAt: "desc" },
        take: 20,
      },
    },
  });

  if (!player) notFound();

  const activeRoster = player.rosterEntries.find((e) => e.active);

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <div className="rounded-3xl border p-6">
        <p className="text-sm opacity-60">{player.game.name}</p>
        <h1 className="mt-2 text-4xl font-bold">{player.nickname}</h1>
        <div className="mt-3 flex flex-wrap gap-3 text-sm opacity-75">
          {player.realName && <span>Nom: {player.realName}</span>}
          {player.country && <span>Pays: {player.country}</span>}
          {player.role && <span>Rôle: {player.role}</span>}
        </div>

        {activeRoster ? (
          <p className="mt-4">
            Équipe actuelle:{" "}
            <Link href={`/teams/${activeRoster.team.slug}`} className="font-semibold underline">
              {activeRoster.team.name}
            </Link>
          </p>
        ) : (
          <p className="mt-4 opacity-70">Aucune équipe active renseignée.</p>
        )}

        {player.bio && <p className="mt-4 max-w-3xl leading-7 opacity-80">{player.bio}</p>}
      </div>

      <section className="mt-10">
        <h2 className="text-2xl font-semibold">Historique d'équipe</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {player.rosterEntries.length === 0 && <div className="rounded-2xl border p-4 opacity-70">Aucun historique disponible.</div>}
          {player.rosterEntries.map((entry) => (
            <div key={entry.id} className="rounded-2xl border p-4">
              <Link href={`/teams/${entry.team.slug}`} className="font-semibold underline">{entry.team.name}</Link>
              <p className="mt-2 text-sm opacity-80">{entry.role ?? "Rôle non renseigné"}</p>
              <p className="text-sm opacity-70">Début: {entry.startDate ? new Date(entry.startDate).toLocaleDateString("fr-FR") : "?"}</p>
              <p className="text-sm opacity-70">Fin: {entry.active ? "Actuel" : entry.endDate ? new Date(entry.endDate).toLocaleDateString("fr-FR") : "Non renseignée"}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-10">
        <h2 className="text-2xl font-semibold">Transferts</h2>
        <div className="mt-4 space-y-3">
          {player.transfers.length === 0 && <div className="rounded-2xl border p-4 opacity-70">Aucun transfert enregistré.</div>}
          {player.transfers.map((transfer) => (
            <div key={transfer.id} className="rounded-2xl border p-4">
              <p>{transfer.fromTeam ? transfer.fromTeam.name : "Sans équipe"} → {transfer.toTeam ? transfer.toTeam.name : "Sans destination"}</p>
              <p className="text-sm opacity-70">{transfer.type ?? "Type inconnu"} · {transfer.effectiveAt ? new Date(transfer.effectiveAt).toLocaleDateString("fr-FR") : "Date inconnue"}</p>
              {transfer.note && <p className="mt-2 text-sm opacity-80">{transfer.note}</p>}
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
