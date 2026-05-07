import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Transferts",
  description: "Tous les transferts de joueurs pour Rocket League, LoL, VALORANT et Counter-Strike.",
};

type SearchParams = Promise<{ game?: string; q?: string }>;

export default async function TransfersPage({ searchParams }: { searchParams: SearchParams }) {
  const { game, q } = await searchParams;

  const games = await prisma.game.findMany({ orderBy: { name: "asc" } });

  const transfers = await prisma.transfer.findMany({
    where: {
      ...(game ? { game: { slug: game } } : {}),
      ...(q ? {
        OR: [
          { player: { nickname: { contains: q, mode: "insensitive" } } },
          { fromTeam: { name: { contains: q, mode: "insensitive" } } },
          { toTeam: { name: { contains: q, mode: "insensitive" } } },
          { note: { contains: q, mode: "insensitive" } },
        ],
      } : {}),
    },
    include: { game: true, player: true, fromTeam: true, toTeam: true },
    orderBy: [{ effectiveAt: "desc" }, { id: "desc" }],
    take: 100,
  });

  return (
    <main className="mx-auto max-w-7xl px-6 py-10">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-4xl font-bold">Transferts</h1>
          <p className="mt-2 opacity-70">Mouvements de roster sur RL, LoL, VALORANT et CS.</p>
        </div>

        <form className="flex flex-col gap-3 md:flex-row">
          <select name="game" defaultValue={game ?? ""} className="rounded-xl border px-4 py-2">
            <option value="">Tous les jeux</option>
            {games.map((item) => (
              <option key={item.id} value={item.slug}>{item.name}</option>
            ))}
          </select>
          <input type="text" name="q" defaultValue={q ?? ""} placeholder="Joueur, équipe..." className="rounded-xl border px-4 py-2" />
          <button type="submit" className="rounded-xl border px-4 py-2 font-medium">Filtrer</button>
        </form>
      </div>

      <div className="mt-8 overflow-x-auto rounded-2xl border">
        <table className="min-w-full text-sm">
          <thead className="border-b bg-neutral-50 text-left">
            <tr>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Jeu</th>
              <th className="px-4 py-3">Joueur</th>
              <th className="px-4 py-3">De</th>
              <th className="px-4 py-3">Vers</th>
              <th className="px-4 py-3">Type</th>
            </tr>
          </thead>
          <tbody>
            {transfers.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-6 opacity-70">Aucun transfert trouvé.</td></tr>
            )}
            {transfers.map((transfer) => (
              <tr key={transfer.id} className="border-b last:border-b-0">
                <td className="px-4 py-3">{transfer.effectiveAt ? new Date(transfer.effectiveAt).toLocaleDateString("fr-FR") : "-"}</td>
                <td className="px-4 py-3">{transfer.game.name}</td>
                <td className="px-4 py-3"><Link href={`/players/${transfer.player.slug}`} className="font-medium underline">{transfer.player.nickname}</Link></td>
                <td className="px-4 py-3">{transfer.fromTeam ? <Link href={`/teams/${transfer.fromTeam.slug}`} className="underline">{transfer.fromTeam.name}</Link> : "-"}</td>
                <td className="px-4 py-3">{transfer.toTeam ? <Link href={`/teams/${transfer.toTeam.slug}`} className="underline">{transfer.toTeam.name}</Link> : "-"}</td>
                <td className="px-4 py-3">{transfer.type ?? "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
