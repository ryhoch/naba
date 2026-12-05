"use client";

import { useState } from "react";

type StatRow = {
  id: string;
  points: number;
  rebounds: number;
  assists: number;
  blocks: number;
  offRebounds?: number;
  defRebounds?: number;
  fgMade?: number;
  fgAttempted?: number;
  twoPointMade?: number;
  twoPointAttempted?: number;
  steals?: number;
  dunks?: number;
  airballs?: number;
  player: {
    id: string;
    name: string;
    teamId: string;
    jerseyNumber: number | null;
    position: string | null;
  };
};

type Team = {
  id: string;
  name: string;
  abbreviation: string;
};

export function BoxScoreClient({
  homeTeam,
  awayTeam,
  playerStats,
}: {
  homeTeam: Team;
  awayTeam: Team;
  playerStats: StatRow[];
}) {
  const [activeTeam, setActiveTeam] = useState<"home" | "away">("home");

  const homeStats = playerStats
    .filter((s) => s.player.teamId === homeTeam.id)
    .sort((a, b) => b.points - a.points);
  const awayStats = playerStats
    .filter((s) => s.player.teamId === awayTeam.id)
    .sort((a, b) => b.points - a.points);

  const rows = activeTeam === "home" ? homeStats : awayStats;

  return (
    <div>
      {/* Team tabs */}
      <div className="flex gap-1 border-b border-[#1e2230] mb-3">
        {(["away", "home"] as const).map((side) => {
          const team = side === "home" ? homeTeam : awayTeam;
          return (
            <button
              key={side}
              onClick={() => setActiveTeam(side)}
              className={`text-[11px] font-heading font-bold tracking-widest px-4 pb-2 transition-colors ${
                activeTeam === side
                  ? "text-white border-b-2 border-[#1B4FA8]"
                  : "text-muted hover:text-white"
              }`}
            >
              {team.name}
            </button>
          );
        })}
      </div>

      {/* Stats table */}
      <div className="overflow-x-auto">
        <table className="w-full font-body text-sm min-w-[750px]">
          <thead>
            <tr className="bg-[#0d0f14] text-[9px] uppercase tracking-widest text-muted">
              <th className="py-2 px-3 text-left">PLAYER</th>
              <th className="py-2 px-3 text-center">PTS</th>
              <th className="py-2 px-3 text-center">REB</th>
              <th className="py-2 px-3 text-center">AST</th>
              <th className="py-2 px-3 text-center">BLK</th>
              <th className="py-2 px-3 text-center">OREB</th>
              <th className="py-2 px-3 text-center">DREB</th>
              <th className="py-2 px-3 text-center">FG</th>
              <th className="py-2 px-3 text-center">2PT</th>
              <th className="py-2 px-3 text-center">STL</th>
              <th className="py-2 px-3 text-center">DUNKS</th>
              <th className="py-2 px-3 text-center">AIR</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((s) => (
              <tr
                key={s.id}
                className="border-b border-[#1e2230]/50 last:border-0"
              >
                <td className="py-2.5 px-3 font-heading font-bold text-white">
                  {s.player.name}
                </td>
                <td className="py-2.5 px-3 text-center font-heading font-bold text-[#C8102E]">
                  {s.points}
                </td>
                <td className="py-2.5 px-3 text-center text-white">{s.rebounds}</td>
                <td className="py-2.5 px-3 text-center text-white">{s.assists}</td>
                <td className="py-2.5 px-3 text-center text-white">{s.blocks}</td>
                <td className="py-2.5 px-3 text-center text-white">{s.offRebounds ?? 0}</td>
                <td className="py-2.5 px-3 text-center text-white">{s.defRebounds ?? 0}</td>
                <td className="py-2.5 px-3 text-center text-white whitespace-nowrap">
                  {s.fgMade ?? 0}-{s.fgAttempted ?? 0}
                </td>
                <td className="py-2.5 px-3 text-center text-white whitespace-nowrap">
                  {s.twoPointMade ?? 0}-{s.twoPointAttempted ?? 0}
                </td>
                <td className="py-2.5 px-3 text-center text-white">{s.steals ?? 0}</td>
                <td className="py-2.5 px-3 text-center text-white">{s.dunks ?? 0}</td>
                <td className="py-2.5 px-3 text-center text-white">{s.airballs ?? 0}</td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={12} className="py-6 text-center text-muted text-xs">
                  No stats recorded for this team
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
