import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");

  const games = await prisma.game.findMany({
    where: status ? { status } : undefined,
    include: {
      homeTeam: {
        select: { id: true, name: true, abbreviation: true, logoSlug: true, logoUrl: true },
      },
      awayTeam: {
        select: { id: true, name: true, abbreviation: true, logoSlug: true, logoUrl: true },
      },
    },
    orderBy: { playedAt: "desc" },
  });

  return NextResponse.json(
    games.map((g) => ({
      id: g.id,
      homeTeamId: g.homeTeamId,
      awayTeamId: g.awayTeamId,
      homeScore: g.homeScore,
      awayScore: g.awayScore,
      playedAt: g.playedAt?.toISOString() ?? null,
      status: g.status,
      week: g.week,
      season: g.season,
      createdAt: g.createdAt.toISOString(),
      homeTeam: {
        ...g.homeTeam,
        abbreviation: g.homeTeam.abbreviation ?? g.homeTeam.name.slice(0, 3).toUpperCase(),
      },
      awayTeam: {
        ...g.awayTeam,
        abbreviation: g.awayTeam.abbreviation ?? g.awayTeam.name.slice(0, 3).toUpperCase(),
      },
    }))
  );
}
