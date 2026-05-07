import "dotenv/config";
import { PrismaClient } from "../app/generated/prisma/client";

const prisma = new PrismaClient();

async function main() {
  const games = [
    { slug: "rocket-league", name: "Rocket League", shortName: "RL" },
    { slug: "league-of-legends", name: "League of Legends", shortName: "LoL" },
    { slug: "valorant", name: "VALORANT", shortName: "VCT" },
    { slug: "counter-strike", name: "Counter-Strike", shortName: "CS" },
  ];

  for (const game of games) {
    await prisma.game.upsert({
      where: { slug: game.slug },
      update: game,
      create: game,
    });
    console.log(`Game seeded: ${game.name}`);
  }

  console.log("Seed complete.");
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
