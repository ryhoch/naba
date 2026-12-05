import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  const series = await prisma.playoffSeries.findMany({
    where: { season: "Season VI" },
    include: {
      team1: { select: { id: true, name: true, abbreviation: true, logoUrl: true, logoSlug: true } },
      team2: { select: { id: true, name: true, abbreviation: true, logoUrl: true, logoSlug: true } },
      winner: { select: { id: true, name: true } },
      games: { orderBy: { gameNumber: "asc" } },
    },
    orderBy: [{ round: "asc" }, { seriesIndex: "asc" }],
  });

  return NextResponse.json(series);
}
