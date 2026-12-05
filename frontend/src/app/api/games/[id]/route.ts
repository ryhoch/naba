import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const game = await prisma.game.findUnique({
    where: { id: params.id },
    include: {
      homeTeam: true,
      awayTeam: true,
      playerStats: {
        include: {
          player: {
            select: {
              id: true,
              name: true,
              teamId: true,
              jerseyNumber: true,
              position: true,
            },
          },
        },
        orderBy: { points: "desc" },
      },
    },
  });

  if (!game) {
    return NextResponse.json({ error: "Game not found" }, { status: 404 });
  }

  return NextResponse.json({
    id: game.id,
    homeScore: game.homeScore,
    awayScore: game.awayScore,
    playedAt: game.playedAt?.toISOString() ?? null,
    status: game.status,
    week: game.week,
    season: game.season,
    createdAt: game.createdAt.toISOString(),
    homeTeam: {
      ...game.homeTeam,
      abbreviation:
        game.homeTeam.abbreviation ??
        game.homeTeam.name.slice(0, 3).toUpperCase(),
      createdAt: game.homeTeam.createdAt.toISOString(),
    },
    awayTeam: {
      ...game.awayTeam,
      abbreviation:
        game.awayTeam.abbreviation ??
        game.awayTeam.name.slice(0, 3).toUpperCase(),
      createdAt: game.awayTeam.createdAt.toISOString(),
    },
    playerStats: game.playerStats.map((s) => ({
      id: s.id,
      points: s.points,
      rebounds: s.rebounds,
      assists: s.assists,
      blocks: s.blocks,
      offRebounds: s.offRebounds,
      defRebounds: s.defRebounds,
      fgMade: s.fgMade,
      fgAttempted: s.fgAttempted,
      twoPointMade: s.twoPointMade,
      twoPointAttempted: s.twoPointAttempted,
      steals: s.steals,
      dunks: s.dunks,
      airballs: s.airballs,
      player: s.player,
    })),
  });
}
