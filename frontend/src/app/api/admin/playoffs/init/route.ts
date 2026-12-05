import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function POST() {
  // Check if bracket already exists
  const existing = await prisma.playoffSeries.findFirst({
    where: { season: "Season VI" },
  });
  if (existing) {
    return NextResponse.json(
      { error: "Bracket already initialized for Season VI" },
      { status: 409 }
    );
  }

  // Fetch teams grouped by division, ordered by wins desc
  const allTeams = await prisma.team.findMany({
    orderBy: [{ wins: "desc" }, { losses: "asc" }, { pointsFor: "desc" }],
  });

  const divA = allTeams.filter((t) => t.division === "A").slice(0, 5);
  const divB = allTeams.filter((t) => t.division === "B").slice(0, 5);

  if (divA.length < 4 || divB.length < 4) {
    return NextResponse.json(
      { error: "Need at least 4 teams per division to initialize bracket" },
      { status: 400 }
    );
  }

  // Create bracket in a transaction
  const result = await prisma.$transaction(async (tx) => {
    // Round 1 (Play-in, Best of 1): #4 vs #5 in each division
    const r1A = await tx.playoffSeries.create({
      data: {
        round: 1, seriesIndex: 0, seriesType: "Best of 1",
        team1Id: divA[3].id, team1Seed: 4,
        team2Id: divA.length >= 5 ? divA[4].id : null, team2Seed: divA.length >= 5 ? 5 : null,
      },
    });
    const r1B = await tx.playoffSeries.create({
      data: {
        round: 1, seriesIndex: 1, seriesType: "Best of 1",
        team1Id: divB[3].id, team1Seed: 4,
        team2Id: divB.length >= 5 ? divB[4].id : null, team2Seed: divB.length >= 5 ? 5 : null,
      },
    });

    // Round 2 (Quarters, Best of 3)
    // A #1 vs play-in winner (team2 TBD), A #2 vs A #3
    const r2A1 = await tx.playoffSeries.create({
      data: {
        round: 2, seriesIndex: 0, seriesType: "Best of 3",
        team1Id: divA[0].id, team1Seed: 1,
        team2Id: null, team2Seed: null,
      },
    });
    const r2A2 = await tx.playoffSeries.create({
      data: {
        round: 2, seriesIndex: 1, seriesType: "Best of 3",
        team1Id: divA[1].id, team1Seed: 2,
        team2Id: divA[2].id, team2Seed: 3,
      },
    });
    // B #1 vs play-in winner, B #2 vs B #3
    const r2B1 = await tx.playoffSeries.create({
      data: {
        round: 2, seriesIndex: 2, seriesType: "Best of 3",
        team1Id: divB[0].id, team1Seed: 1,
        team2Id: null, team2Seed: null,
      },
    });
    const r2B2 = await tx.playoffSeries.create({
      data: {
        round: 2, seriesIndex: 3, seriesType: "Best of 3",
        team1Id: divB[1].id, team1Seed: 2,
        team2Id: divB[2].id, team2Seed: 3,
      },
    });

    // Round 3 (Division Finals, Best of 3)
    const r3A = await tx.playoffSeries.create({
      data: { round: 3, seriesIndex: 0, seriesType: "Best of 3" },
    });
    const r3B = await tx.playoffSeries.create({
      data: { round: 3, seriesIndex: 1, seriesType: "Best of 3" },
    });

    // Round 4 (Championship, Best of 3)
    const r4 = await tx.playoffSeries.create({
      data: { round: 4, seriesIndex: 0, seriesType: "Best of 3" },
    });

    // Link advancement: play-in winners → round 2 team2 slot
    await tx.playoffSeries.update({
      where: { id: r1A.id },
      data: { nextSeriesId: r2A1.id, nextSeriesSlot: 2 },
    });
    await tx.playoffSeries.update({
      where: { id: r1B.id },
      data: { nextSeriesId: r2B1.id, nextSeriesSlot: 2 },
    });

    // Quarter winners → division finals
    await tx.playoffSeries.update({
      where: { id: r2A1.id },
      data: { nextSeriesId: r3A.id, nextSeriesSlot: 1 },
    });
    await tx.playoffSeries.update({
      where: { id: r2A2.id },
      data: { nextSeriesId: r3A.id, nextSeriesSlot: 2 },
    });
    await tx.playoffSeries.update({
      where: { id: r2B1.id },
      data: { nextSeriesId: r3B.id, nextSeriesSlot: 1 },
    });
    await tx.playoffSeries.update({
      where: { id: r2B2.id },
      data: { nextSeriesId: r3B.id, nextSeriesSlot: 2 },
    });

    // Division champs → championship
    await tx.playoffSeries.update({
      where: { id: r3A.id },
      data: { nextSeriesId: r4.id, nextSeriesSlot: 1 },
    });
    await tx.playoffSeries.update({
      where: { id: r3B.id },
      data: { nextSeriesId: r4.id, nextSeriesSlot: 2 },
    });

    return { created: 9 };
  });

  return NextResponse.json({ ok: true, ...result });
}
