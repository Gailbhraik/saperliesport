const LIQUIPEDIA_BASE_URL = process.env.LIQUIPEDIA_BASE_URL!;
const LIQUIPEDIA_API_KEY = process.env.LIQUIPEDIA_API_KEY!;

export type LPGameSlug =
  | "rocketleague"
  | "leagueoflegends"
  | "valorant"
  | "counterstrike";

async function lpFetch<T>(path: string, params?: Record<string, string>) {
  const url = new URL(path, LIQUIPEDIA_BASE_URL);

  if (params) {
    for (const [key, value] of Object.entries(params)) {
      url.searchParams.set(key, value);
    }
  }

  const res = await fetch(url.toString(), {
    headers: {
      Authorization: `Apikey ${LIQUIPEDIA_API_KEY}`,
      Accept: "application/json",
    },
    next: { revalidate: 300 },
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Liquipedia error ${res.status}: ${text}`);
  }

  return res.json() as Promise<T>;
}

export async function getLiquipediaTeams(game: LPGameSlug) {
  return lpFetch<any>("/teams", { wiki: game, limit: "100" });
}

export async function getLiquipediaPlayers(game: LPGameSlug) {
  return lpFetch<any>("/players", { wiki: game, limit: "100" });
}

export async function getLiquipediaTransfers(game: LPGameSlug) {
  return lpFetch<any>("/transfers", { wiki: game, limit: "100" });
}

export async function getLiquipediaMatches(game: LPGameSlug) {
  return lpFetch<any>("/matches", { wiki: game, limit: "100" });
}
