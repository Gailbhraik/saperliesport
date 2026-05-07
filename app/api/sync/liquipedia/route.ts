import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  getLiquipediaTeams,
  getLiquipediaPlayers,
  getLiquipediaTransfers,
  getLiquipediaMatches,
  type LPGameSlug,
} from "@/lib/providers/liquipedia";
import { slugify } from "@/lib/slug";

const GAME_MAP: Record<LPGameSlug, { dbSlug: string; dbName: string; shortName: string }> = {
  rocketleague: { dbSlug: "rocket-league", dbName: "Rocket League", shortName: "RL" },
  leagueoflegends: { dbSlug: "league-of-legends", dbName: "League of Legends", shortName: "LoL" },
  valorant: { dbSlug: "valorant", dbName: "VALORANT", shortName: "VCT" },
  counterstrike: { dbSlug: "counter-strike", dbName: "Counter-Strike", shortName: "CS" },
};

function parseDate(v: unknown): Date | null {
  if (!v || typeof v !== "string") return null;
  const d = new Date(v);
  return isNaN(d.getTime()) ? null : d;
}

function asString(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const s = v.trim();
  return s.length ? s : null;
}

function asInt(v: unknown): number | null {
  if (typeof v === "number" && isFinite(v)) return v;
  if (typeof v === "string" && v.trim()) { const n = Number(v); return isFinite(n) ? n : null; }
  return null;
}

function extractArray(res: unknown): any[] {
  if (Array.isArray((res as any)?.result)) return (res as any).result;
  if (Array.isArray((res as any)?.data)) return (res as any).data;
  if (Array.isArray(res)) return res as any[];
  return [];
}

async function ensureGame(key: LPGameSlug) {
  const cfg = GAME_MAP[key];
  return prisma.game.upsert({
    where: { slug: cfg.dbSlug },
    update: { name: cfg.dbName },
    create: { slug: cfg.dbSlug, name: cfg.dbName, shortName: cfg.shortName },
  });
}

async function upsertTeam(gameId: string, raw: any) {
  const name = asString(raw.name) ?? asString(raw.title) ?? asString(raw.team) ?? "Unknown Team";
  const slug = slugify(asString(raw.slug) ?? asString(raw.pagename) ?? name);
  const team = await prisma.team.upsert({
    where: { gameId_slug: { gameId, slug } },
    update: { name, country: asString(raw.country), logoUrl: asString(raw.logo) ?? asString(raw.image), bio: asString(raw.bio) },
    create: { gameId, name, slug, country: asString(raw.country), logoUrl: asString(raw.logo) ?? asString(raw.image), bio: asString(raw.bio) },
  });
  const externalId = asString(raw.id) ?? asString(raw.pageid) ?? asString(raw.pagename) ?? slug;
  await prisma.externalRef.upsert({
    where: { source_entityType_externalId: { source: "liquipedia", entityType: "team", externalId } },
    update: { entityId: team.id, externalUrl: asString(raw.url) },
    create: { source: "liquipedia", entityType: "team", entityId: team.id, externalId, externalUrl: asString(raw.url) },
  });
  return team;
}

async function upsertPlayer(gameId: string, raw: any) {
  const nickname = asString(raw.nickname) ?? asString(raw.name) ?? asString(raw.player) ?? "Unknown Player";
  const slug = slugify(asString(raw.slug) ?? asString(raw.pagename) ?? nickname);
  const player = await prisma.player.upsert({
    where: { gameId_slug: { gameId, slug } },
    update: { nickname, realName: asString(raw.realname) ?? asString(raw.realName), country: asString(raw.country), role: asString(raw.role) ?? asString(raw.position), avatarUrl: asString(raw.image), bio: asString(raw.bio) },
    create: { gameId, nickname, slug, realName: asString(raw.realname) ?? asString(raw.realName), country: asString(raw.country), role: asString(raw.role) ?? asString(raw.position), avatarUrl: asString(raw.image), bio: asString(raw.bio) },
  });
  const externalId = asString(raw.id) ?? asString(raw.pageid) ?? asString(raw.pagename) ?? slug;
  await prisma.externalRef.upsert({
    where: { source_entityType_externalId: { source: "liquipedia", entityType: "player", externalId } },
    update: { entityId: player.id, externalUrl: asString(raw.url) },
    create: { source: "liquipedia", entityType: "player", entityId: player.id, externalId, externalUrl: asString(raw.url) },
  });
  return player;
}

async function upsertTournament(gameId: string, raw: any) {
  const name = asString(raw.tournament) ?? asString(raw.tournamentName) ?? asString(raw.event) ?? asString(raw.name);
  if (!name) return null;
  const slug = slugify(asString(raw.tournamentSlug) ?? name);
  const tournament = await prisma.tournament.upsert({
    where: { gameId_slug: { gameId, slug } },
    update: { name, tier: asString(raw.tier), location: asString(raw.location), prizePool: asString(raw.prizepool) ?? asString(raw.prizePool), startDate: parseDate(raw.startDate), endDate: parseDate(raw.endDate), imageUrl: asString(raw.image) },
    create: { gameId, name, slug, tier: asString(raw.tier), location: asString(raw.location), prizePool: asString(raw.prizepool) ?? asString(raw.prizePool), startDate: parseDate(raw.startDate), endDate: parseDate(raw.endDate), imageUrl: asString(raw.image) },
  });
  const externalId = asString(raw.tournamentId) ?? slug;
  await prisma.externalRef.upsert({
    where: { source_entityType_externalId: { source: "liquipedia", entityType: "tournament", externalId } },
    update: { entityId: tournament.id, externalUrl: asString(raw.url) },
    create: { source: "liquipedia", entityType: "tournament", entityId: tournament.id, externalId, externalUrl: asString(raw.url) },
  });
  return tournament;
}

async function upsertTransfer(gameId: string, raw: any) {
  const playerName = asString(raw.player) ?? asString(raw.nickname) ?? (Array.isArray(raw.players) ? asString(raw.players[0]) : null);
  if (!playerName) return null;
  const player = await prisma.player.upsert({
    where: { gameId_slug: { gameId, slug: slugify(playerName) } },
    update: { nickname: playerName },
    create: { gameId, nickname: playerName, slug: slugify(playerName) },
  });
  const fromName = asString(raw.from?.team) ?? asString(raw.fromTeam) ?? asString(raw.oldTeam);
  const toName = asString(raw.to?.team) ?? asString(raw.toTeam) ?? asString(raw.newTeam);
  const fromTeam = fromName ? await prisma.team.upsert({ where: { gameId_slug: { gameId, slug: slugify(fromName) } }, update: { name: fromName }, create: { gameId, name: fromName, slug: slugify(fromName) } }) : null;
  const toTeam = toName ? await prisma.team.upsert({ where: { gameId_slug: { gameId, slug: slugify(toName) } }, update: { name: toName }, create: { gameId, name: toName, slug: slugify(toName) } }) : null;
  const effectiveAt = parseDate(raw.date) ?? parseDate(raw.effectiveAt);
  const uniqueId = asString(raw.id) ?? `${player.id}:${fromTeam?.id ?? "none"}:${toTeam?.id ?? "none"}:${effectiveAt?.toISOString() ?? "unknown"}`;
  await prisma.transfer.upsert({
    where: { id: uniqueId },
    update: { type: asString(raw.type), note: asString(raw.note), effectiveAt, fromTeamId: fromTeam?.id, toTeamId: toTeam?.id },
    create: { id: uniqueId, gameId, playerId: player.id, fromTeamId: fromTeam?.id, toTeamId: toTeam?.id, type: asString(raw.type), note: asString(raw.note), effectiveAt },
  });
  if (toTeam) {
    await prisma.teamRoster.upsert({
      where: { teamId_playerId_startDate: { teamId: toTeam.id, playerId: player.id, startDate: effectiveAt ?? new Date("2000-01-01T00:00:00.000Z") } },
      update: { active: true, endDate: null },
      create: { teamId: toTeam.id, playerId: player.id, startDate: effectiveAt ?? new Date("2000-01-01T00:00:00.000Z"), active: true },
    });
  }
  return true;
}

async function upsertMatch(gameId: string, raw: any) {
  const homeName = asString(raw.team1) ?? asString(raw.homeTeam) ?? asString(raw.opponent1?.name);
  const awayName = asString(raw.team2) ?? asString(raw.awayTeam) ?? asString(raw.opponent2?.name);
  if (!homeName || !awayName) return null;
  const homeTeam = await prisma.team.upsert({ where: { gameId_slug: { gameId, slug: slugify(homeName) } }, update: { name: homeName }, create: { gameId, name: homeName, slug: slugify(homeName) } });
  const awayTeam = await prisma.team.upsert({ where: { gameId_slug: { gameId, slug: slugify(awayName) } }, update: { name: awayName }, create: { gameId, name: awayName, slug: slugify(awayName) } });
  const tournament = await upsertTournament(gameId, raw);
  const externalId = asString(raw.id) ?? asString(raw.matchId) ?? `${homeTeam.slug}-vs-${awayTeam.slug}-${asString(raw.date) ?? "unknown"}`;
  const rawStatus = (asString(raw.status) ?? "scheduled").toLowerCase();
  const status = rawStatus.includes("live") ? "live" : rawStatus.includes("complete") || rawStatus.includes("finish") ? "completed" : rawStatus.includes("post") ? "postponed" : rawStatus.includes("cancel") ? "canceled" : "scheduled";
  const match = await prisma.match.upsert({
    where: { id: externalId },
    update: { tournamentId: tournament?.id, homeTeamId: homeTeam.id, awayTeamId: awayTeam.id, format: asString(raw.format), roundLabel: asString(raw.round) ?? asString(raw.stage), status: status as any, scheduledAt: parseDate(raw.date) ?? parseDate(raw.scheduledAt), startedAt: parseDate(raw.startedAt), endedAt: parseDate(raw.endedAt), homeScore: asInt(raw.team1score) ?? asInt(raw.homeScore), awayScore: asInt(raw.team2score) ?? asInt(raw.awayScore), streamUrl: asString(raw.stream) ?? asString(raw.streamUrl), vodUrl: asString(raw.vodUrl), patchedAt: new Date() },
    create: { id: externalId, gameId, tournamentId: tournament?.id, homeTeamId: homeTeam.id, awayTeamId: awayTeam.id, format: asString(raw.format), roundLabel: asString(raw.round) ?? asString(raw.stage), status: status as any, scheduledAt: parseDate(raw.date) ?? parseDate(raw.scheduledAt), startedAt: parseDate(raw.startedAt), endedAt: parseDate(raw.endedAt), homeScore: asInt(raw.team1score) ?? asInt(raw.homeScore), awayScore: asInt(raw.team2score) ?? asInt(raw.awayScore), streamUrl: asString(raw.stream) ?? asString(raw.streamUrl), vodUrl: asString(raw.vodUrl), patchedAt: new Date() },
  });
  await prisma.externalRef.upsert({
    where: { source_entityType_externalId: { source: "liquipedia", entityType: "match", externalId } },
    update: { entityId: match.id, externalUrl: asString(raw.url) },
    create: { source: "liquipedia", entityType: "match", entityId: match.id, externalId, externalUrl: asString(raw.url) },
  });
  return match;
}

async function syncOneGame(key: LPGameSlug) {
  const game = await ensureGame(key);
  const [teamsRes, playersRes, transfersRes, matchesRes] = await Promise.all([
    getLiquipediaTeams(key),
    getLiquipediaPlayers(key),
    getLiquipediaTransfers(key),
    getLiquipediaMatches(key),
  ]);
  const teams = extractArray(teamsRes);
  const players = extractArray(playersRes);
  const transfers = extractArray(transfersRes);
  const matches = extractArray(matchesRes);
  for (const item of teams) await upsertTeam(game.id, item);
  for (const item of players) await upsertPlayer(game.id, item);
  for (const item of transfers) await upsertTransfer(game.id, item);
  for (const item of matches) await upsertMatch(game.id, item);
  return { game: game.slug, teams: teams.length, players: players.length, transfers: transfers.length, matches: matches.length };
}

export async function POST(req: NextRequest) {
  const secret = req.headers.get("x-sync-secret");
  if (!process.env.SYNC_SECRET || secret !== process.env.SYNC_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { searchParams } = new URL(req.url);
  const game = searchParams.get("game") as LPGameSlug | "all" | null;
  const keys: LPGameSlug[] = (!game || game === "all") ? ["rocketleague", "leagueoflegends", "valorant", "counterstrike"] : [game as LPGameSlug];
  const startedAt = Date.now();
  const results = [];
  for (const key of keys) {
    const result = await syncOneGame(key);
    results.push(result);
  }
  return NextResponse.json({ ok: true, durationMs: Date.now() - startedAt, results });
}
