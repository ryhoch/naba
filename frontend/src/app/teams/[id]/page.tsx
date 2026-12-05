import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { format } from "date-fns";
import TeamLogo from "@/components/TeamLogo";
import PlayerAvatar from "@/components/PlayerAvatar";

export const dynamic = "force-dynamic";

export default async function TeamDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const team = await prisma.team.findUnique({
    where: { id: params.id },
    include: {
      players: {
        include: {
          stats: {
            include: { game: { select: { status: true } } },
          },
        },
        orderBy: [{ isSubstitute: "asc" }, { jerseyNumber: "asc" }],
      },
      homeGames: {
        where: { status: "FINAL" },
        include: {
          awayTeam: { select: { id: true, name: true, abbreviation: true, logoUrl: true } },
        },
        orderBy: { playedAt: "desc" },
      },
      awayGames: {
        where: { status: "FINAL" },
        include: {
          homeTeam: { select: { id: true, name: true, abbreviation: true, logoUrl: true } },
        },
        orderBy: { playedAt: "desc" },
      },
    },
  });

  if (!team) notFound();

  // Build full game log
  type GameEntry = {
    id: string;
    playedAt: Date | null;
    week: number | null;
    isHome: boolean;
    myScore: number;
    oppScore: number;
    opponent: { id: string; name: string; abbreviation: string | null; logoUrl: string | null };
  };

  const gameLog: GameEntry[] = [
    ...team.homeGames.map((g) => ({
      id: g.id,
      playedAt: g.playedAt,
      week: g.week,
      isHome: true,
      myScore: g.homeScore ?? 0,
      oppScore: g.awayScore ?? 0,
      opponent: g.awayTeam,
    })),
    ...team.awayGames.map((g) => ({
      id: g.id,
      playedAt: g.playedAt,
      week: g.week,
      isHome: false,
      myScore: g.awayScore ?? 0,
      oppScore: g.homeScore ?? 0,
      opponent: g.homeTeam,
    })),
  ].sort((a, b) => {
    if (b.playedAt && a.playedAt) return new Date(b.playedAt).getTime() - new Date(a.playedAt).getTime();
    return 0;
  });

  // H2H from game log
  const h2h: Record<string, { wins: number; losses: number; name: string; id: string }> = {};
  for (const g of gameLog) {
    const oid = g.opponent.id;
    if (!h2h[oid]) h2h[oid] = { wins: 0, losses: 0, name: g.opponent.name, id: oid };
    if (g.myScore > g.oppScore) h2h[oid].wins++;
    else h2h[oid].losses++;
  }

  const gp = team.wins + team.losses;
  const ppg = gp > 0 ? (team.pointsFor / gp).toFixed(1) : "—";
  const papg = gp > 0 ? (team.pointsAgainst / gp).toFixed(1) : "—";
  const diff = team.pointsFor - team.pointsAgainst;
  const diffStr = diff > 0 ? `+${diff}` : `${diff}`;
  const winPct = gp > 0 ? (team.wins / gp).toFixed(3).replace(/^0/, "") : ".000";

  // Player stats helper
  function playerAvgs(player: NonNullable<typeof team>["players"][0]) {
    const finalStats = player.stats.filter((s) => s.game.status === "FINAL");
    const n = finalStats.length;
    if (n === 0) return { ppg: 0, rpg: 0, apg: 0, fgPct: 0 };
    const sum = (f: "points" | "rebounds" | "assists" | "fgMade" | "fgAttempted") =>
      finalStats.reduce((a, s) => a + s[f], 0);
    const fgm = sum("fgMade");
    const fga = sum("fgAttempted");
    return {
      ppg: Math.round((sum("points") / n) * 10) / 10,
      rpg: Math.round((sum("rebounds") / n) * 10) / 10,
      apg: Math.round((sum("assists") / n) * 10) / 10,
      fgPct: fga > 0 ? Math.round((fgm / fga) * 1000) / 10 : 0,
    };
  }

  const starters = team.players.filter((p) => !p.isSubstitute);
  const subs = team.players.filter((p) => p.isSubstitute);
  const h2hEntries = Object.values(h2h).filter((r) => r.wins + r.losses > 0);

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <Link
        href="/standings"
        className="text-muted text-xs font-heading tracking-widest hover:text-white transition-colors mb-6 inline-block"
      >
        ← STANDINGS
      </Link>

      {/* Header */}
      <div className="espn-card p-6 mb-6">
        <div className="flex items-center gap-5">
          <TeamLogo logoUrl={team.logoUrl} name={team.name} size={72} />
          <div>
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="font-heading font-black text-3xl text-white tracking-wide">
                {team.name}
              </h1>
              {team.division && (
                <span className="bg-[#1B4FA8]/20 text-[#1B4FA8] text-[10px] font-heading font-bold tracking-widest px-2 py-0.5 rounded border border-[#1B4FA8]/30">
                  DIV {team.division}
                </span>
              )}
            </div>
            <p className="text-muted text-lg font-heading font-bold mt-1">
              {team.wins}–{team.losses}
            </p>
            <p className="text-muted text-xs mt-0.5">
              Point Diff: <span className={diff > 0 ? "text-green-400" : diff < 0 ? "text-red-400" : "text-muted"}>{diffStr}</span>
            </p>
          </div>
        </div>
      </div>

      {/* Season Stats */}
      <div className="espn-card p-4 mb-6">
        <p className="espn-section-header mb-4">Season Stats</p>
        <div className="grid grid-cols-4 gap-4 text-center">
          {[
            { label: "PPG", value: ppg },
            { label: "PAPG", value: papg },
            { label: "DIFF", value: gp > 0 ? diffStr : "—" },
            { label: "WIN%", value: winPct },
          ].map(({ label, value }) => (
            <div key={label}>
              <p className="espn-stat-big text-[#C8102E]">{value}</p>
              <p className="text-muted text-[10px] font-heading tracking-widest mt-0.5">{label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Roster */}
      <div className="espn-card p-4 mb-6">
        <p className="espn-section-header mb-4">Roster</p>
        {starters.length === 0 ? (
          <p className="text-muted text-sm">No players yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[480px]">
              <thead>
                <tr className="bg-[#0d0f14] text-[9px] uppercase tracking-widest text-muted">
                  <th className="py-2 px-3 text-left">Player</th>
                  <th className="py-2 px-2 text-center">#</th>
                  <th className="py-2 px-2 text-center">POS</th>
                  <th className="py-2 px-2 text-center">PPG</th>
                  <th className="py-2 px-2 text-center">RPG</th>
                  <th className="py-2 px-2 text-center">APG</th>
                  <th className="py-2 px-2 text-center">FG%</th>
                </tr>
              </thead>
              <tbody>
                {starters.map((p) => {
                  const avgs = playerAvgs(p);
                  return (
                    <tr key={p.id} className="border-b border-[#1e2230]/50 hover:bg-[#1c2029] transition-colors">
                      <td className="py-2 px-3">
                        <Link href={`/players/${p.id}`} className="flex items-center gap-2 hover:opacity-80 transition-opacity">
                          <PlayerAvatar headshotUrl={p.headshotUrl} name={p.name} size={24} />
                          <span className="text-white font-heading font-semibold">{p.name}</span>
                        </Link>
                      </td>
                      <td className="py-2 px-2 text-center text-muted text-xs">
                        {p.jerseyNumber !== null ? `#${p.jerseyNumber}` : "—"}
                      </td>
                      <td className="py-2 px-2 text-center text-muted text-xs">{p.position ?? "—"}</td>
                      <td className="py-2 px-2 text-center font-heading font-bold text-white">{avgs.ppg.toFixed(1)}</td>
                      <td className="py-2 px-2 text-center font-heading font-bold text-white">{avgs.rpg.toFixed(1)}</td>
                      <td className="py-2 px-2 text-center font-heading font-bold text-white">{avgs.apg.toFixed(1)}</td>
                      <td className="py-2 px-2 text-center text-muted text-xs">{avgs.fgPct.toFixed(1)}%</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {subs.length > 0 && (
          <div className="mt-4">
            <p className="text-muted text-[10px] font-heading tracking-widest mb-2">SUBSTITUTES</p>
            <div className="space-y-1">
              {subs.map((p) => (
                <Link
                  key={p.id}
                  href={`/players/${p.id}`}
                  className="flex items-center gap-2 px-3 py-1.5 hover:bg-[#1c2029] rounded transition-colors"
                >
                  <PlayerAvatar headshotUrl={p.headshotUrl} name={p.name} size={20} />
                  <span className="text-muted text-sm font-heading">{p.name}</span>
                  {p.jerseyNumber !== null && (
                    <span className="text-muted text-xs">#{p.jerseyNumber}</span>
                  )}
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Game Log */}
      {gameLog.length > 0 && (
        <div className="espn-card p-4 mb-6">
          <p className="espn-section-header mb-4">Game Log</p>
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[480px]">
              <thead>
                <tr className="bg-[#0d0f14] text-[9px] uppercase tracking-widest text-muted">
                  <th className="py-2 px-3 text-left">Date</th>
                  <th className="py-2 px-3 text-left">Opponent</th>
                  <th className="py-2 px-2 text-center">H/A</th>
                  <th className="py-2 px-2 text-center">Result</th>
                  <th className="py-2 px-2 text-center">Score</th>
                  <th className="py-2 px-2 text-center">Diff</th>
                </tr>
              </thead>
              <tbody>
                {gameLog.map((g) => {
                  const won = g.myScore > g.oppScore;
                  const d = g.myScore - g.oppScore;
                  return (
                    <tr key={g.id} className="border-b border-[#1e2230]/50 hover:bg-[#1c2029] transition-colors">
                      <td className="py-2 px-3 text-muted text-xs">
                        {g.playedAt ? format(new Date(g.playedAt), "MMM d") : g.week ? `Wk ${g.week}` : "—"}
                      </td>
                      <td className="py-2 px-3">
                        <Link href={`/teams/${g.opponent.id}`} className="flex items-center gap-1.5 hover:opacity-80 transition-opacity">
                          <TeamLogo logoUrl={g.opponent.logoUrl} name={g.opponent.name} size={14} />
                          <span className="text-white text-xs font-heading font-semibold">
                            {g.opponent.abbreviation ?? g.opponent.name.slice(0, 3)}
                          </span>
                        </Link>
                      </td>
                      <td className="py-2 px-2 text-center text-muted text-xs">{g.isHome ? "HOME" : "AWAY"}</td>
                      <td className={`py-2 px-2 text-center text-xs font-heading font-bold ${won ? "text-green-400" : "text-red-400"}`}>
                        {won ? "W" : "L"}
                      </td>
                      <td className="py-2 px-2 text-center text-white text-xs">
                        {g.myScore}–{g.oppScore}
                      </td>
                      <td className={`py-2 px-2 text-center text-xs font-bold ${d > 0 ? "text-green-400" : "text-red-400"}`}>
                        {d > 0 ? `+${d}` : d}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Head-to-Head */}
      {h2hEntries.length > 0 && (
        <div className="espn-card p-4">
          <p className="espn-section-header mb-4">Head-to-Head Record</p>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#0d0f14] text-[9px] uppercase tracking-widest text-muted">
                  <th className="py-2 px-3 text-left">Opponent</th>
                  <th className="py-2 px-2 text-center">W</th>
                  <th className="py-2 px-2 text-center">L</th>
                  <th className="py-2 px-2 text-center">Win%</th>
                </tr>
              </thead>
              <tbody>
                {h2hEntries.sort((a, b) => b.wins - a.wins).map((r) => {
                  const total = r.wins + r.losses;
                  const pct = (r.wins / total).toFixed(3).replace(/^0/, "");
                  return (
                    <tr key={r.id} className="border-b border-[#1e2230]/50 hover:bg-[#1c2029] transition-colors">
                      <td className="py-2 px-3">
                        <Link href={`/teams/${r.id}`} className="text-white font-heading font-semibold hover:text-[#C8102E] transition-colors">
                          {r.name}
                        </Link>
                      </td>
                      <td className="py-2 px-2 text-center text-green-400 font-bold">{r.wins}</td>
                      <td className="py-2 px-2 text-center text-red-400 font-bold">{r.losses}</td>
                      <td className="py-2 px-2 text-center text-muted text-xs">{pct}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
