import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

type SortField = "ppg" | "rpg" | "apg" | "bpg" | "efficiencyRating";
const VALID_SORT: SortField[] = ["ppg", "rpg", "apg", "bpg", "efficiencyRating"];

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const sortByParam = searchParams.get("sortBy") ?? "ppg";
  const sortBy: SortField = VALID_SORT.includes(sortByParam as SortField)
    ? (sortByParam as SortField)
    : "ppg";

  const players = await prisma.player.findMany({
    where: { isActive: true },
    include: {
      team: {
        select: { id: true, name: true, abbreviation: true, logoSlug: true, logoUrl: true },
      },
      stats: {
        select: { points: true, rebounds: true, assists: true, blocks: true },
      },
    },
  });

  const avg = (arr: number[]) =>
    arr.length > 0
      ? Math.round((arr.reduce((a, b) => a + b, 0) / arr.length) * 10) / 10
      : 0;

  const withStats = players.map((p) => {
    const gp = p.stats.length;
    const pts = p.stats.map((s) => s.points);
    const reb = p.stats.map((s) => s.rebounds);
    const ast = p.stats.map((s) => s.assists);
    const blk = p.stats.map((s) => s.blocks);
    const ppg = avg(pts);
    const rpg = avg(reb);
    const apg = avg(ast);
    const bpg = avg(blk);
    const efficiencyRating = Math.round((ppg + rpg + apg + bpg) * 10) / 10;

    return {
      id: p.id,
      name: p.name,
      position: p.position,
      jerseyNumber: p.jerseyNumber,
      team: {
        id: p.team.id,
        name: p.team.name,
        abbreviation: p.team.abbreviation ?? p.team.name.slice(0, 3).toUpperCase(),
        logoSlug: p.team.logoSlug,
        logoUrl: p.team.logoUrl,
      },
      gamesPlayed: gp,
      totalPoints: pts.reduce((a, b) => a + b, 0),
      totalRebounds: reb.reduce((a, b) => a + b, 0),
      totalAssists: ast.reduce((a, b) => a + b, 0),
      totalBlocks: blk.reduce((a, b) => a + b, 0),
      ppg,
      rpg,
      apg,
      bpg,
      efficiencyRating,
    };
  });

  withStats.sort((a, b) => b[sortBy] - a[sortBy]);

  return NextResponse.json(withStats);
}
