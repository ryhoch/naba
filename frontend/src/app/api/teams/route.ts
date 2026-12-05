import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  const teams = await prisma.team.findMany({
    include: { _count: { select: { players: true } } },
    orderBy: [{ wins: "desc" }, { losses: "asc" }, { name: "asc" }],
  });

  return NextResponse.json(
    teams.map((t) => {
      const gp = t.wins + t.losses;
      return {
        id: t.id,
        name: t.name,
        abbreviation: t.abbreviation ?? t.name.slice(0, 3).toUpperCase(),
        logoSlug: t.logoSlug,
        logoUrl: t.logoUrl,
        division: t.division,
        wins: t.wins,
        losses: t.losses,
        pointsFor: t.pointsFor,
        pointsAgainst: t.pointsAgainst,
        gamesPlayed: gp,
        winPct: gp > 0 ? Math.round((t.wins / gp) * 1000) / 1000 : 0,
        playersCount: t._count.players,
      };
    })
  );
}
