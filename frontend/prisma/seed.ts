import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// ─── Season VI League Data ────────────────────────────────────────────────────

const TEAMS = [
  {
    name: "UHHH",
    preseasonRank: 1,
    powerScore: 8.08,
    logoSlug: "uhhh",
    players: [
      { name: "Tanner", jerseyNumber: 3, preseasonRank: 3, powerScore: 8.06 },
      { name: "Isaac", jerseyNumber: 11, preseasonRank: 11, powerScore: 5.67 },
    ],
  },
  {
    name: "Roger That",
    preseasonRank: 2,
    powerScore: 7.27,
    logoSlug: "roger-that",
    players: [
      { name: "Peko", jerseyNumber: 1, preseasonRank: 1, powerScore: 9.71 },
      { name: "Cam", jerseyNumber: 19, preseasonRank: 19, powerScore: 4.59 },
    ],
  },
  {
    name: "Bashers",
    preseasonRank: 3,
    powerScore: 7.00,
    logoSlug: "bashers",
    players: [
      { name: "Zim", jerseyNumber: 7, preseasonRank: 7, powerScore: 6.55 },
      { name: "NH", jerseyNumber: 8, preseasonRank: 8, powerScore: 6.28 },
    ],
  },
  {
    name: "Ricky's Rebels",
    preseasonRank: 4,
    powerScore: 6.36,
    logoSlug: "rickeys-rebels",
    players: [
      { name: "Adrian", jerseyNumber: 4, preseasonRank: 4, powerScore: 7.60 },
      { name: "DLP", jerseyNumber: 18, preseasonRank: 18, powerScore: 4.70 },
    ],
  },
  {
    name: "The Chads",
    preseasonRank: 5,
    powerScore: 6.33,
    logoSlug: "chads",
    players: [
      { name: "Gio", jerseyNumber: 6, preseasonRank: 6, powerScore: 6.85 },
      { name: "Jack", jerseyNumber: 10, preseasonRank: 10, powerScore: 5.85 },
    ],
  },
  {
    name: "The Bunglers",
    preseasonRank: 6,
    powerScore: 6.30,
    logoSlug: "bunglar",
    players: [
      { name: "Max", jerseyNumber: 9, preseasonRank: 9, powerScore: 6.05 },
      { name: "Carter", jerseyNumber: 14, preseasonRank: 14, powerScore: 5.20 },
    ],
  },
  {
    name: "Nantucket's Finest",
    preseasonRank: 7,
    powerScore: 5.82,
    logoSlug: "nantuckets-finest",
    players: [
      { name: "Ethan", jerseyNumber: 2, preseasonRank: 2, powerScore: 9.20 },
      { name: "Tort", jerseyNumber: 20, preseasonRank: 20, powerScore: 4.48 },
    ],
  },
  {
    name: "Blue Collar Brick Layers",
    preseasonRank: 8,
    powerScore: 5.58,
    logoSlug: "blue-collar-brick-layers",
    players: [
      { name: "AB", jerseyNumber: 5, preseasonRank: 5, powerScore: 7.20 },
      { name: "Yad", jerseyNumber: 16, preseasonRank: 16, powerScore: 4.94 },
    ],
  },
  {
    name: "Bodabucks",
    preseasonRank: 9,
    powerScore: 4.67,
    logoSlug: "bodabucks",
    players: [
      { name: "Hoff", jerseyNumber: 12, preseasonRank: 12, powerScore: 5.50 },
      { name: "Trevor", jerseyNumber: 15, preseasonRank: 15, powerScore: 5.07 },
    ],
  },
  {
    name: "Zyn Dynasty",
    preseasonRank: 10,
    powerScore: 3.64,
    logoSlug: "zyn-dynasty",
    players: [
      { name: "Ryland", jerseyNumber: 13, preseasonRank: 13, powerScore: 5.35 },
      { name: "Bab", jerseyNumber: 17, preseasonRank: 17, powerScore: 4.82 },
    ],
  },
];

async function main() {
  console.log("Seeding NABA Season VI database...");

  // ── Upsert teams + players ─────────────────────────────────────────────────
  const teamMap: Record<string, string> = {}; // name → id

  for (const teamData of TEAMS) {
    const team = await prisma.team.upsert({
      where: { name: teamData.name },
      update: {
        preseasonRank: teamData.preseasonRank,
        powerScore: teamData.powerScore,
        logoSlug: teamData.logoSlug,
      },
      create: {
        name: teamData.name,
        preseasonRank: teamData.preseasonRank,
        powerScore: teamData.powerScore,
        logoSlug: teamData.logoSlug,
      },
    });
    teamMap[teamData.name] = team.id;

    for (const p of teamData.players) {
      const existing = await prisma.player.findFirst({
        where: { name: p.name, teamId: team.id },
      });
      if (!existing) {
        await prisma.player.create({
          data: {
            name: p.name,
            jerseyNumber: p.jerseyNumber,
            preseasonRank: p.preseasonRank,
            powerScore: p.powerScore,
            teamId: team.id,
          },
        });
      } else {
        await prisma.player.update({
          where: { id: existing.id },
          data: { powerScore: p.powerScore },
        });
      }
    }
  }

  console.log("Teams and players seeded (Season VI power scores).");

  // ── Seed all 45 regular season games ──────────────────────────────────────
  // Each of the 10 teams plays every other team exactly once = C(10,2) = 45 games
  const teamNames = TEAMS.map((t) => t.name);
  let week = 1;
  let gamesThisWeek = 0;

  for (let i = 0; i < teamNames.length; i++) {
    for (let j = i + 1; j < teamNames.length; j++) {
      const aId = teamMap[teamNames[i]];
      const bId = teamMap[teamNames[j]];
      const existingGame = await prisma.game.findFirst({
        where: { teamAId: aId, teamBId: bId },
      });
      if (!existingGame) {
        await prisma.game.create({
          data: { teamAId: aId, teamBId: bId, week },
        });
      }
      gamesThisWeek++;
      if (gamesThisWeek >= 5) {
        week++;
        gamesThisWeek = 0;
      }
    }
  }

  console.log("Season schedule seeded (45 games).");

  console.log("\nSeed complete! NABA Season VI ready.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
