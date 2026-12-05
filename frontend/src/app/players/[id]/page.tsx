import { notFound } from "next/navigation";
import Link from "next/link";
import { format } from "date-fns";
import { prisma } from "@/lib/prisma";
import PlayerAvatar from "@/components/PlayerAvatar";
import TeamLogo from "@/components/TeamLogo";

export const dynamic = "force-dynamic";

export default async function PlayerDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const player = await prisma.player.findUnique({
    where: { id: params.id },
    include: {
      team: {
        select: { id: true, name: true, abbreviation: true, logoUrl: true },
      },
      stats: {
        include: {
          game: {
            select: {
              id: true,
              homeTeamId: true,
              awayTeamId: true,
              homeScore: true,
              awayScore: true,
              playedAt: true,
              status: true,
              week: true,
              homeTeam: { select: { id: true, name: true, abbreviation: true, logoUrl: true } },
              awayTeam: { select: { id: true, name: true, abbreviation: true, logoUrl: true } },
            },
          },
        },
        orderBy: { game: { playedAt: "desc" } },
      },
    },
  });

  if (!player) notFound();

  const finalStats = player.stats.filter((s) => s.game.status === "FINAL");
  const gp = finalStats.length;

  const sum = (field: keyof (typeof finalStats)[0]) =>
    finalStats.reduce((acc, s) => acc + (s[field] as number), 0);

  const avg = (field: keyof (typeof finalStats)[0]) =>
    gp > 0 ? Math.round((sum(field) / gp) * 10) / 10 : 0;

  const totalFgm = sum("fgMade");
  const totalFga = sum("fgAttempted");
  const fgPct = totalFga > 0 ? Math.round((totalFgm / totalFga) * 1000) / 10 : 0;
  const ppg = avg("points");
  const rpg = avg("rebounds");
  const apg = avg("assists");
  const bpg = avg("blocks");
  const spg = avg("steals");
  const eff = Math.round((ppg + rpg + apg + bpg + spg) * 10) / 10;

  const isSubstitute = player.isSubstitute;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Back link */}
      <Link
        href="/players"
        className="text-muted text-xs font-heading tracking-widest hover:text-white transition-colors mb-6 inline-block"
      >
        ← ALL PLAYERS
      </Link>

      {/* Player header */}
      <div className="espn-card p-6 mb-6">
        <div className="flex items-center gap-5">
          <div className="relative shrink-0">
            <PlayerAvatar headshotUrl={player.headshotUrl} name={player.name} size={72} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              {player.jerseyNumber !== null && (
                <span className="text-muted text-lg font-heading font-black">
                  #{player.jerseyNumber}
                </span>
              )}
              <h1 className="font-heading font-black text-3xl text-white tracking-wide">
                {player.name}
              </h1>
              {isSubstitute && (
                <span className="bg-[#C8102E]/20 text-[#C8102E] text-[10px] font-heading font-bold tracking-widest px-2 py-0.5 rounded border border-[#C8102E]/30">
                  SUB
                </span>
              )}
            </div>
            <div className="flex items-center gap-3 flex-wrap">
              <Link href={`/teams/${player.team.id}`} className="flex items-center gap-1.5 hover:opacity-80 transition-opacity">
                <TeamLogo logoUrl={player.team.logoUrl} name={player.team.name} size={18} />
                <span className="text-white font-heading font-semibold text-sm">
                  {player.team.name}
                </span>
              </Link>
              {(player.position || isSubstitute) && (
                <span className="text-muted text-xs font-heading">
                  {isSubstitute ? "Substitute" : player.position}
                </span>
              )}
              <span className="text-muted text-xs">{gp} GP</span>
            </div>
          </div>
        </div>
      </div>

      {/* Season stats cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        {/* Averages */}
        <div className="espn-card p-4">
          <p className="espn-section-header mb-4">Season Averages</p>
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: "PPG", value: ppg.toFixed(1) },
              { label: "RPG", value: rpg.toFixed(1) },
              { label: "APG", value: apg.toFixed(1) },
              { label: "BPG", value: bpg.toFixed(1) },
              { label: "FG%", value: fgPct.toFixed(1) + "%" },
              { label: "EFF", value: eff.toFixed(1) },
            ].map(({ label, value }) => (
              <div key={label} className="text-center">
                <p className="espn-stat-big text-[#C8102E]">{value}</p>
                <p className="text-muted text-[10px] font-heading tracking-widest mt-0.5">{label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Totals */}
        <div className="espn-card p-4">
          <p className="espn-section-header mb-4">Season Totals</p>
          <div className="grid grid-cols-4 gap-3">
            {[
              { label: "PTS", value: sum("points") },
              { label: "REB", value: sum("rebounds") },
              { label: "AST", value: sum("assists") },
              { label: "BLK", value: sum("blocks") },
              { label: "FGM", value: totalFgm },
              { label: "FGA", value: totalFga },
              { label: "STL", value: sum("steals") },
              { label: "DUNKS", value: sum("dunks") },
            ].map(({ label, value }) => (
              <div key={label} className="text-center">
                <p className="espn-stat-big text-white">{value}</p>
                <p className="text-muted text-[10px] font-heading tracking-widest mt-0.5">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Game log */}
      <div className="espn-card p-4">
        <p className="espn-section-header mb-4">Game Log</p>
        {finalStats.length === 0 ? (
          <p className="text-muted text-sm py-4 text-center">No games logged yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full font-body text-sm min-w-[640px]">
              <thead>
                <tr className="bg-[#0d0f14] text-[9px] uppercase tracking-widest text-muted">
                  <th className="py-2 px-3 text-left">Date</th>
                  <th className="py-2 px-3 text-left">Opponent</th>
                  <th className="py-2 px-2 text-center">Result</th>
                  <th className="py-2 px-2 text-center">PTS</th>
                  <th className="py-2 px-2 text-center">REB</th>
                  <th className="py-2 px-2 text-center">AST</th>
                  <th className="py-2 px-2 text-center">BLK</th>
                  <th className="py-2 px-2 text-center">FG</th>
                  <th className="py-2 px-2 text-center">STL</th>
                  <th className="py-2 px-2 text-center">DUNKS</th>
                </tr>
              </thead>
              <tbody>
                {finalStats.map((s) => {
                  const g = s.game;
                  const isHome = g.homeTeamId === player.teamId;
                  const opponent = isHome ? g.awayTeam : g.homeTeam;
                  const myScore = isHome ? (g.homeScore ?? 0) : (g.awayScore ?? 0);
                  const oppScore = isHome ? (g.awayScore ?? 0) : (g.homeScore ?? 0);
                  const won = myScore > oppScore;
                  const resultLabel = `${won ? "W" : "L"} ${myScore}-${oppScore}`;
                  const dateLabel = g.playedAt
                    ? format(new Date(g.playedAt), "MMM d")
                    : g.week
                    ? `Wk ${g.week}`
                    : "—";

                  return (
                    <tr
                      key={s.id}
                      className="border-b border-[#1e2230]/50 hover:bg-[#1c2029] transition-colors"
                    >
                      <td className="py-2 px-3 text-muted text-xs">{dateLabel}</td>
                      <td className="py-2 px-3 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span className="text-muted text-[10px]">{isHome ? "vs" : "@"}</span>
                          <TeamLogo logoUrl={opponent.logoUrl} name={opponent.name} size={14} />
                          <span className="text-white text-xs font-heading font-semibold">
                            {opponent.abbreviation ?? opponent.name.slice(0, 3)}
                          </span>
                        </div>
                      </td>
                      <td className={`py-2 px-2 text-center text-xs font-heading font-bold ${won ? "text-green-400" : "text-red-400"}`}>
                        {resultLabel}
                      </td>
                      <td className="py-2 px-2 text-center font-heading font-bold text-white">{s.points}</td>
                      <td className="py-2 px-2 text-center font-heading font-bold text-white">{s.rebounds}</td>
                      <td className="py-2 px-2 text-center font-heading font-bold text-white">{s.assists}</td>
                      <td className="py-2 px-2 text-center font-heading font-bold text-white">{s.blocks}</td>
                      <td className="py-2 px-2 text-center text-muted text-xs">{s.fgMade}-{s.fgAttempted}</td>
                      <td className="py-2 px-2 text-center font-heading font-bold text-white">{s.steals}</td>
                      <td className="py-2 px-2 text-center font-heading font-bold text-white">{s.dunks}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
