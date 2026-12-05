import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

type LeaderRow = {
  id: string;
  name: string;
  team: { name: string; abbreviation: string; logoUrl: string | null };
  gamesPlayed: number;
  ppg: number;
  rpg: number;
  apg: number;
  bpg: number;
};

export async function GET() {
  const players = await prisma.player.findMany({
    where: { isActive: true },
    include: {
      team: { select: { id: true, name: true, abbreviation: true, logoUrl: true } },
      stats: {
        select: { points: true, rebounds: true, assists: true, blocks: true },
      },
    },
  });

  const avg = (arr: number[]) =>
    arr.length > 0
      ? Math.round((arr.reduce((a, b) => a + b, 0) / arr.length) * 10) / 10
      : 0;

  const withStats: LeaderRow[] = players
    .map((p) => {
      const gp = p.stats.length;
      if (gp === 0) return null;
      return {
        id: p.id,
        name: p.name,
        team: {
          name: p.team.name,
          abbreviation:
            p.team.abbreviation ?? p.team.name.slice(0, 3).toUpperCase(),
          logoUrl: p.team.logoUrl,
        },
        gamesPlayed: gp,
        ppg: avg(p.stats.map((s) => s.points)),
        rpg: avg(p.stats.map((s) => s.rebounds)),
        apg: avg(p.stats.map((s) => s.assists)),
        bpg: avg(p.stats.map((s) => s.blocks)),
      };
    })
    .filter((p): p is LeaderRow => p !== null);

  const top10 = (field: keyof LeaderRow) =>
    [...withStats]
      .sort((a, b) => (b[field] as number) - (a[field] as number))
      .slice(0, 10);

  return NextResponse.json({
    scoring: top10("ppg"),
    rebounding: top10("rpg"),
    assists: top10("apg"),
    blocks: top10("bpg"),
  });
}
