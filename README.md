# saperliesport

Site de suivi esport pour Rocket League, League of Legends, VALORANT et Counter-Strike.

## Stack

- Next.js 16 (App Router)
- TypeScript
- Tailwind CSS
- Prisma ORM
- PostgreSQL

## Sources de données

- [Liquipedia API](https://liquipedia.net/api) — équipes, joueurs, transferts, tournois
- [PandaScore API](https://www.pandascore.co) — matchs live, fixtures (à venir en V2)

## Installation

```bash
npm install
npx prisma migrate dev --name init
npx prisma db seed
npm run dev
```

Ouvre ensuite [http://localhost:3000](http://localhost:3000).

## Variables d'environnement

Copie `.env.example` en `.env` :

```env
DATABASE_URL="postgres://..."
LIQUIPEDIA_BASE_URL="https://api.liquipedia.net/api/v3"
LIQUIPEDIA_API_KEY="..."
SYNC_SECRET="..."
```

## Routes

| Route | Description |
|---|---|
| `/` | Accueil, matchs live, transferts, équipes |
| `/games/[game]` | Page par jeu |
| `/teams/[slug]` | Fiche équipe |
| `/players/[slug]` | Fiche joueur |
| `/matches/[id]` | Fiche match |
| `/tournaments/[slug]` | Fiche tournoi |
| `/transfers` | Liste des transferts |
| `POST /api/sync/liquipedia` | Sync données Liquipedia |

## Sync manuel

```bash
curl -X POST "http://localhost:3000/api/sync/liquipedia?game=all" \
  -H "x-sync-secret: your_secret"
```
