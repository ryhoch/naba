"use client";

import { useState } from "react";
import Link from "next/link";

type PlayerRow = {
  id: string;
  name: string;
  team: { name: string };
  gamesPlayed: number;
  ppg: number; rpg: number; apg: number; bpg: number; spg: number; dpg: number;
  totalPts: number; totalReb: number; totalAst: number; totalBlk: number; totalStl: number; totalDunks: number;
};

type Leaders = {
  scoring: PlayerRow[];
  rebounding: PlayerRow[];
  assists: PlayerRow[];
  blocks: PlayerRow[];
  steals: PlayerRow[];
  dunks: PlayerRow[];
};

type Props = { data: { perGame: Leaders; totals: Leaders } };

const RANK_CLASS = ["espn-rank-gold", "espn-rank-silver", "espn-rank-bronze"];

function LeaderModule({
  title,
  players,
  statKey,
  label,
}: {
  title: string;
  players: PlayerRow[];
  statKey: keyof PlayerRow;
  label: string;
}) {
  return (
    <div>
      <p className="espn-section-header mb-3">{title}</p>
      <div className="espn-card">
        {players.length === 0 ? (
          <p className="text-muted text-xs py-6 text-center">No data yet</p>
        ) : (
          players.map((p, i) => (
            <div
              key={p.id}
              className="flex items-center gap-3 px-4 py-2.5 border-b border-[#1e2230]/40 last:border-0 hover:bg-[#1c2029] transition-colors"
            >
              <span className={`w-6 h-6 rounded text-[9px] font-heading font-black flex items-center justify-center shrink-0 ${RANK_CLASS[i] ?? "espn-rank-plain"}`}>
                {i + 1}
              </span>
              <div className="flex-1 min-w-0">
                <Link
                  href={`/players/${p.id}`}
                  className="font-heading font-bold text-white text-sm hover:text-[#1B4FA8] transition-colors"
                >
                  {p.name}
                </Link>
                <span className="text-muted text-[10px] ml-1.5">{p.team.name}</span>
              </div>
              <div className="flex items-end gap-0.5 shrink-0">
                <span className="espn-stat-big text-[#C8102E]">
                  {typeof p[statKey] === "number"
                    ? Number.isInteger(p[statKey])
                      ? String(p[statKey])
                      : (p[statKey] as number).toFixed(1)
                    : "—"}
                </span>
                <span className="text-muted text-[10px] mb-0.5 ml-0.5">{label}</span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export function StatsLeadersClient({ data }: Props) {
  const [view, setView] = useState<"perGame" | "totals">("perGame");
  const leaders = view === "perGame" ? data.perGame : data.totals;
  const isPg = view === "perGame";

  return (
    <div>
      {/* View switcher */}
      <div className="flex gap-2 mb-6">
        {(["perGame", "totals"] as const).map((v) => (
          <button
            key={v}
            onClick={() => setView(v)}
            className={`text-xs font-heading font-bold tracking-widest px-4 py-1.5 rounded transition-colors ${
              view === v
                ? "bg-[#1B4FA8] text-white"
                : "bg-[#16191f] text-muted border border-[#1e2230] hover:text-white"
            }`}
          >
            {v === "perGame" ? "Per Game" : "Totals"}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <LeaderModule title="Scoring Leaders" players={leaders.scoring} statKey={isPg ? "ppg" : "totalPts"} label={isPg ? "PPG" : "PTS"} />
        <LeaderModule title="Rebounding Leaders" players={leaders.rebounding} statKey={isPg ? "rpg" : "totalReb"} label={isPg ? "RPG" : "REB"} />
        <LeaderModule title="Assists Leaders" players={leaders.assists} statKey={isPg ? "apg" : "totalAst"} label={isPg ? "APG" : "AST"} />
        <LeaderModule title="Blocks Leaders" players={leaders.blocks} statKey={isPg ? "bpg" : "totalBlk"} label={isPg ? "BPG" : "BLK"} />
        <LeaderModule title="Steals Leaders" players={leaders.steals} statKey={isPg ? "spg" : "totalStl"} label={isPg ? "SPG" : "STL"} />
        <LeaderModule title="Dunks Leaders" players={leaders.dunks} statKey={isPg ? "dpg" : "totalDunks"} label={isPg ? "DPG" : "DUNKS"} />
      </div>
    </div>
  );
}
