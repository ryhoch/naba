"use client";

import { useState } from "react";
import Link from "next/link";

type LeaderPlayer = {
  id: string;
  name: string;
  team: { name: string };
  ppg: number;
  rpg: number;
  apg: number;
  bpg: number;
};

type Leaders = {
  scoring: LeaderPlayer[];
  rebounding: LeaderPlayer[];
  assists: LeaderPlayer[];
  blocks: LeaderPlayer[];
};

type Tab = "PTS" | "REB" | "AST" | "BLK";

const RANK_CLASS = ["espn-rank-gold", "espn-rank-silver", "espn-rank-bronze"];

export function LeadersClient({ leaders }: { leaders: Leaders }) {
  const [activeTab, setActiveTab] = useState<Tab>("PTS");

  const tabs: {
    label: Tab;
    data: LeaderPlayer[];
    stat: keyof LeaderPlayer;
    suffix: string;
  }[] = [
    { label: "PTS", data: leaders.scoring, stat: "ppg", suffix: "PPG" },
    { label: "REB", data: leaders.rebounding, stat: "rpg", suffix: "RPG" },
    { label: "AST", data: leaders.assists, stat: "apg", suffix: "APG" },
    { label: "BLK", data: leaders.blocks, stat: "bpg", suffix: "BPG" },
  ];

  const active = tabs.find((t) => t.label === activeTab)!;

  return (
    <div>
      {/* Tabs */}
      <div className="flex gap-4 border-b border-[#1e2230] mb-1">
        {tabs.map(({ label }) => (
          <button
            key={label}
            onClick={() => setActiveTab(label)}
            className={`text-[11px] font-heading font-bold tracking-widest pb-2 transition-colors ${
              activeTab === label
                ? "text-white border-b-2 border-[#1B4FA8]"
                : "text-muted hover:text-white"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* List */}
      {active.data.length === 0 ? (
        <p className="text-muted text-xs py-6 text-center">No stats recorded yet</p>
      ) : (
        active.data.slice(0, 5).map((player, i) => (
          <div
            key={player.id}
            className="flex items-center gap-3 py-2.5 border-b border-[#1e2230]/50 last:border-0"
          >
            <span
              className={`w-6 h-6 rounded text-[9px] font-heading font-black flex items-center justify-center shrink-0 ${
                RANK_CLASS[i] ?? "espn-rank-plain"
              }`}
            >
              {i + 1}
            </span>
            <div className="flex-1 min-w-0">
              <Link href={`/players/${player.id}`} className="font-heading font-bold text-white text-sm hover:text-[#1B4FA8] transition-colors">
                {player.name}
              </Link>
              <span className="text-muted text-[10px] ml-1.5">
                {player.team.name}
              </span>
            </div>
            <div className="flex items-end gap-0.5 shrink-0">
              <span className="espn-stat-big text-[#C8102E]">
                {(player[active.stat] as number).toFixed(1)}
              </span>
              <span className="text-muted text-[10px] mb-0.5 ml-0.5">
                {active.suffix}
              </span>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
