import Link from "next/link";
import { prisma } from "@/lib/prisma";
import TeamLogo from "@/components/TeamLogo";

export const dynamic = "force-dynamic";

export default async function StandingsPage() {
  const [teams, finalGames] = await Promise.all([
    prisma.team.findMany(),
    prisma.game.findMany({ where: { status: "FINAL" }, select: { homeTeamId: true, awayTeamId: true, homeScore: true, awayScore: true } }),
  ]);

  // Build H2H win map: h2hWins[teamA][teamB] = wins teamA has vs teamB
  const h2hWins: Record<string, Record<string, number>> = {};
  for (const g of finalGames) {
    if (g.homeScore === null || g.awayScore === null) continue;
    const homeWon = g.homeScore > g.awayScore;
    const winner = homeWon ? g.homeTeamId : g.awayTeamId;
    const loser = homeWon ? g.awayTeamId : g.homeTeamId;
    if (!h2hWins[winner]) h2hWins[winner] = {};
    h2hWins[winner][loser] = (h2hWins[winner][loser] ?? 0) + 1;
  }

  // Sort: division asc → wins desc → losses asc → H2H wins desc → point diff desc → name asc
  teams.sort((a, b) => {
    const ad = a.division ?? "A";
    const bd = b.division ?? "A";
    if (ad !== bd) return ad < bd ? -1 : 1;
    if (b.wins !== a.wins) return b.wins - a.wins;
    if (a.losses !== b.losses) return a.losses - b.losses;
    // H2H tiebreaker: compare wins against each other
    const aOverB = h2hWins[a.id]?.[b.id] ?? 0;
    const bOverA = h2hWins[b.id]?.[a.id] ?? 0;
    if (aOverB !== bOverA) return bOverA - aOverB;
    const aDiff = a.pointsFor - a.pointsAgainst;
    const bDiff = b.pointsFor - b.pointsAgainst;
    if (bDiff !== aDiff) return bDiff - aDiff;
    return a.name.localeCompare(b.name);
  });

  const divATeams = teams.filter((t) => (t.division ?? "A") === "A");
  const divBTeams = teams.filter((t) => t.division === "B");

  function DivisionTable({
    label,
    divTeams,
  }: {
    label: string;
    divTeams: typeof teams;
  }) {
    return (
      <div>
        <p className="espn-section-header mb-0">{label}</p>
        <div className="espn-card overflow-hidden">
          <div className="overflow-x-auto">
            <div className="bg-[#0d0f14] text-[9px] uppercase tracking-widest text-muted grid grid-cols-[2rem_1fr_auto_auto_auto_auto_auto_auto_auto] gap-x-3 px-3 py-2 min-w-[520px]">
              <span />
              <span>TEAM</span>
              <span className="w-8 text-center">GP</span>
              <span className="w-8 text-center">W</span>
              <span className="w-8 text-center">L</span>
              <span className="w-12 text-center">PCT</span>
              <span className="w-12 text-center">PF</span>
              <span className="w-12 text-center">PA</span>
              <span className="w-12 text-center">DIFF</span>
            </div>

            {divTeams.map((t, i) => {
              const gp = t.wins + t.losses;
              const pct =
                gp > 0 ? (t.wins / gp).toFixed(3).replace(/^0/, "") : ".000";
              const diff = t.pointsFor - t.pointsAgainst;
              const diffStr = diff > 0 ? `+${diff}` : `${diff}`;
              const rankCls =
                i === 0
                  ? "espn-rank-gold"
                  : i === 1
                  ? "espn-rank-silver"
                  : i === 2
                  ? "espn-rank-bronze"
                  : "espn-rank-plain";

              return (
                <div
                  key={t.id}
                  className="grid grid-cols-[2rem_1fr_auto_auto_auto_auto_auto_auto_auto] items-center gap-x-3 px-3 py-2.5 border-t border-[#1e2230]/40 hover:bg-[#1c2029] transition-colors min-w-[520px]"
                >
                  <span
                    className={`w-5 h-5 rounded text-[9px] font-heading font-bold flex items-center justify-center ${rankCls}`}
                  >
                    {i + 1}
                  </span>
                  <Link href={`/teams/${t.id}`} className="flex items-center gap-2 min-w-0 hover:opacity-80 transition-opacity">
                    <TeamLogo logoUrl={t.logoUrl} name={t.name} size={24} />
                    <span className="font-heading font-semibold text-sm text-white truncate">
                      {t.name}
                    </span>
                  </Link>
                  <span className="w-8 text-center text-muted text-sm">{gp}</span>
                  <span className="w-8 text-center text-green-400 font-bold text-sm">
                    {t.wins}
                  </span>
                  <span className="w-8 text-center text-red-400 font-bold text-sm">
                    {t.losses}
                  </span>
                  <span className="w-12 text-center text-muted text-sm">{pct}</span>
                  <span className="w-12 text-center text-muted text-sm">{t.pointsFor}</span>
                  <span className="w-12 text-center text-muted text-sm">{t.pointsAgainst}</span>
                  <span
                    className={`w-12 text-center text-sm font-bold ${
                      diff > 0 ? "text-green-400" : diff < 0 ? "text-red-400" : "text-muted"
                    }`}
                  >
                    {diffStr}
                  </span>
                </div>
              );
            })}

            {divTeams.length === 0 && (
              <p className="py-6 text-center text-muted text-sm min-w-[520px]">No teams yet</p>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="font-heading font-black text-3xl text-white mb-1">
        NABA SEASON VI STANDINGS
      </h1>
      <p className="text-muted text-sm mb-6">2025–26 Regular Season</p>

      <div className="space-y-6">
        <DivisionTable label="DIVISION A" divTeams={divATeams} />
        <DivisionTable label="DIVISION B" divTeams={divBTeams} />
      </div>
    </div>
  );
}
