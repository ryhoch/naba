import { prisma } from "@/lib/prisma";
import { PlayersTable, type PlayerRow } from "@/components/PlayersTable";

export const dynamic = "force-dynamic";

async function buildPlayerRows(where: object): Promise<PlayerRow[]> {
  const players = await prisma.player.findMany({
    where: { isActive: true, ...where },
    include: {
      team: {
        select: { id: true, name: true, abbreviation: true, logoSlug: true, logoUrl: true },
      },
      stats: {
        select: {
          points: true, rebounds: true, assists: true, blocks: true,
          offRebounds: true, defRebounds: true, fgMade: true, fgAttempted: true,
          twoPointMade: true, twoPointAttempted: true, steals: true, dunks: true, airballs: true,
        },
      },
    },
  });

  const avg = (arr: number[]) =>
    arr.length > 0 ? Math.round((arr.reduce((a, b) => a + b, 0) / arr.length) * 10) / 10 : 0;

  return players.map((p) => {
    const gp = p.stats.length;
    const totalFgm = p.stats.reduce((s, r) => s + r.fgMade, 0);
    const totalFga = p.stats.reduce((s, r) => s + r.fgAttempted, 0);
    const fgPct = totalFga > 0 ? Math.round((totalFgm / totalFga) * 1000) / 10 : 0;
    const ppg = avg(p.stats.map((s) => s.points));
    const rpg = avg(p.stats.map((s) => s.rebounds));
    const apg = avg(p.stats.map((s) => s.assists));
    const bpg = avg(p.stats.map((s) => s.blocks));
    const spg = avg(p.stats.map((s) => s.steals));
    const dpg = avg(p.stats.map((s) => s.dunks));

    return {
      id: p.id,
      name: p.name,
      headshotUrl: p.headshotUrl,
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
      ppg,
      rpg,
      apg,
      bpg,
      orpg: avg(p.stats.map((s) => s.offRebounds)),
      drpg: avg(p.stats.map((s) => s.defRebounds)),
      fgmPg: avg(p.stats.map((s) => s.fgMade)),
      fgaPg: avg(p.stats.map((s) => s.fgAttempted)),
      twoPmPg: avg(p.stats.map((s) => s.twoPointMade)),
      twoPaPg: avg(p.stats.map((s) => s.twoPointAttempted)),
      spg,
      dpg,
      abpg: avg(p.stats.map((s) => s.airballs)),
      fgPct,
      efficiencyRating: Math.round((ppg + rpg + apg + bpg + spg) * 10) / 10,
      totalPts: p.stats.reduce((s, r) => s + r.points, 0),
      totalReb: p.stats.reduce((s, r) => s + r.rebounds, 0),
      totalAst: p.stats.reduce((s, r) => s + r.assists, 0),
      totalBlk: p.stats.reduce((s, r) => s + r.blocks, 0),
      totalOreb: p.stats.reduce((s, r) => s + r.offRebounds, 0),
      totalDreb: p.stats.reduce((s, r) => s + r.defRebounds, 0),
      totalFgm,
      totalFga,
      totalStl: p.stats.reduce((s, r) => s + r.steals, 0),
      totalDunks: p.stats.reduce((s, r) => s + r.dunks, 0),
      totalAirballs: p.stats.reduce((s, r) => s + r.airballs, 0),
    };
  });
}

export default async function PlayersPage() {
  const [starters, subs] = await Promise.all([
    buildPlayerRows({ isSubstitute: false }),
    buildPlayerRows({ isSubstitute: true }),
  ]);
  starters.sort((a, b) => b.ppg - a.ppg);
  subs.sort((a, b) => b.ppg - a.ppg);

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <p className="espn-section-header mb-1">
        <span className="text-2xl font-black text-white normal-case tracking-normal font-heading">
          Player Stats
        </span>
      </p>
      <p className="text-muted text-sm mb-6 mt-2">Season VI · All Players</p>

      <div className="espn-card p-4">
        <PlayersTable players={starters} />
      </div>

      {subs.length > 0 && (
        <div className="mt-10">
          <p className="espn-section-header mb-1">
            <span className="text-xl font-black text-white normal-case tracking-normal font-heading">
              Substitutes
            </span>
          </p>
          <p className="text-muted text-sm mb-4 mt-1">Players eligible to sub for any team</p>
          <div className="espn-card p-4">
            <PlayersTable players={subs} />
          </div>
        </div>
      )}
    </div>
  );
}
