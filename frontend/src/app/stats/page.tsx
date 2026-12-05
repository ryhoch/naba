import { prisma } from "@/lib/prisma";
import { StatsLeadersClient } from "@/components/StatsLeadersClient";

export const dynamic = "force-dynamic";

async function getLeadersData() {
  const players = await prisma.player.findMany({
    where: { isActive: true },
    include: {
      team: { select: { id: true, name: true, abbreviation: true } },
      stats: {
        select: {
          points: true, rebounds: true, assists: true, blocks: true, steals: true, dunks: true,
        },
      },
    },
  });

  const avg = (arr: number[]) =>
    arr.length > 0 ? Math.round((arr.reduce((a, b) => a + b, 0) / arr.length) * 10) / 10 : 0;

  const withStats = players
    .filter((p) => p.stats.length > 0)
    .map((p) => ({
      id: p.id,
      name: p.name,
      team: { name: p.team.name },
      gamesPlayed: p.stats.length,
      // per-game
      ppg: avg(p.stats.map((s) => s.points)),
      rpg: avg(p.stats.map((s) => s.rebounds)),
      apg: avg(p.stats.map((s) => s.assists)),
      bpg: avg(p.stats.map((s) => s.blocks)),
      spg: avg(p.stats.map((s) => s.steals)),
      dpg: avg(p.stats.map((s) => s.dunks)),
      // totals
      totalPts: p.stats.reduce((s, r) => s + r.points, 0),
      totalReb: p.stats.reduce((s, r) => s + r.rebounds, 0),
      totalAst: p.stats.reduce((s, r) => s + r.assists, 0),
      totalBlk: p.stats.reduce((s, r) => s + r.blocks, 0),
      totalStl: p.stats.reduce((s, r) => s + r.steals, 0),
      totalDunks: p.stats.reduce((s, r) => s + r.dunks, 0),
    }));

  const top10pg = (field: "ppg" | "rpg" | "apg" | "bpg" | "spg" | "dpg") =>
    [...withStats].sort((a, b) => b[field] - a[field]).slice(0, 10);

  const top10tot = (field: "totalPts" | "totalReb" | "totalAst" | "totalBlk" | "totalStl" | "totalDunks") =>
    [...withStats].sort((a, b) => b[field] - a[field]).slice(0, 10);

  return {
    perGame: {
      scoring: top10pg("ppg"),
      rebounding: top10pg("rpg"),
      assists: top10pg("apg"),
      blocks: top10pg("bpg"),
      steals: top10pg("spg"),
      dunks: top10pg("dpg"),
    },
    totals: {
      scoring: top10tot("totalPts"),
      rebounding: top10tot("totalReb"),
      assists: top10tot("totalAst"),
      blocks: top10tot("totalBlk"),
      steals: top10tot("totalStl"),
      dunks: top10tot("totalDunks"),
    },
  };
}

export default async function StatsPage() {
  const data = await getLeadersData();

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <h1 className="font-heading font-black text-3xl text-white mb-1">STAT LEADERS</h1>
      <p className="text-muted text-sm mb-6">Season VI</p>
      <StatsLeadersClient data={data} />
    </div>
  );
}
