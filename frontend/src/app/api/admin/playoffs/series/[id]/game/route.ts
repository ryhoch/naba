import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const GameResultSchema = z.object({
  team1Score: z.number().int().min(0),
  team2Score: z.number().int().min(0),
});

export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const body = await req.json();
  const parse = GameResultSchema.safeParse(body);
  if (!parse.success) {
    return NextResponse.json({ error: parse.error.flatten() }, { status: 400 });
  }
  const { team1Score, team2Score } = parse.data;

  const series = await prisma.playoffSeries.findUnique({
    where: { id: params.id },
    include: { games: true },
  });
  if (!series) {
    return NextResponse.json({ error: "Series not found" }, { status: 404 });
  }
  if (series.winnerId) {
    return NextResponse.json({ error: "Series already complete" }, { status: 409 });
  }

  const gameNumber = series.games.length + 1;
  const winsNeeded = series.seriesType === "Best of 1" ? 1 : 2;

  // Create the game
  await prisma.playoffGame.create({
    data: {
      seriesId: series.id,
      gameNumber,
      team1Score,
      team2Score,
    },
  });

  // Update wins
  const newTeam1Wins = series.team1Wins + (team1Score > team2Score ? 1 : 0);
  const newTeam2Wins = series.team2Wins + (team2Score > team1Score ? 1 : 0);

  const team1Won = newTeam1Wins >= winsNeeded;
  const team2Won = newTeam2Wins >= winsNeeded;
  const winnerId = team1Won ? series.team1Id : team2Won ? series.team2Id : null;
  const winnerSeed = team1Won ? series.team1Seed : team2Won ? series.team2Seed : null;

  const updated = await prisma.playoffSeries.update({
    where: { id: series.id },
    data: {
      team1Wins: newTeam1Wins,
      team2Wins: newTeam2Wins,
      ...(winnerId ? { winnerId } : {}),
    },
  });

  // Advance winner to next series
  if (winnerId && series.nextSeriesId && series.nextSeriesSlot) {
    const slot = series.nextSeriesSlot;
    await prisma.playoffSeries.update({
      where: { id: series.nextSeriesId },
      data: {
        ...(slot === 1
          ? { team1Id: winnerId, team1Seed: winnerSeed }
          : { team2Id: winnerId, team2Seed: winnerSeed }),
      },
    });
  }

  return NextResponse.json(updated);
}
