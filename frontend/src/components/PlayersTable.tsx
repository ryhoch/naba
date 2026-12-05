"use client";

import { useState } from "react";
import Link from "next/link";
import PlayerAvatar from "@/components/PlayerAvatar";
import TeamLogo from "@/components/TeamLogo";

type PlayerTeam = {
  id: string;
  name: string;
  abbreviation: string;
  logoSlug: string | null;
  logoUrl: string | null;
};

export type PlayerRow = {
  id: string;
  name: string;
  headshotUrl: string | null;
  position: string | null;
  jerseyNumber: number | null;
  team: PlayerTeam;
  gamesPlayed: number;
  // Per-game
  ppg: number;
  rpg: number;
  apg: number;
  bpg: number;
  orpg: number;
  drpg: number;
  fgmPg: number;
  fgaPg: number;
  twoPmPg: number;
  twoPaPg: number;
  spg: number;
  dpg: number;
  abpg: number;
  fgPct: number;
  efficiencyRating: number;
  // Totals
  totalPts: number;
  totalReb: number;
  totalAst: number;
  totalBlk: number;
  totalOreb: number;
  totalDreb: number;
  totalFgm: number;
  totalFga: number;
  totalStl: number;
  totalDunks: number;
  totalAirballs: number;
};

type PerGameSortKey =
  | "ppg" | "rpg" | "apg" | "bpg"
  | "orpg" | "drpg" | "fgmPg" | "fgaPg"
  | "spg" | "dpg" | "abpg" | "fgPct" | "efficiencyRating";

type TotalsSortKey =
  | "totalPts" | "totalReb" | "totalAst" | "totalBlk"
  | "totalOreb" | "totalDreb" | "totalFgm" | "totalFga"
  | "fgPct" | "totalStl" | "totalDunks" | "totalAirballs" | "gamesPlayed";

const PG_TABS: { label: string; key: PerGameSortKey }[] = [
  { label: "PPG",   key: "ppg" },
  { label: "RPG",   key: "rpg" },
  { label: "APG",   key: "apg" },
  { label: "BPG",   key: "bpg" },
  { label: "OREB",  key: "orpg" },
  { label: "DREB",  key: "drpg" },
  { label: "SPG",   key: "spg" },
  { label: "DUNKS", key: "dpg" },
  { label: "AIR",   key: "abpg" },
  { label: "FG%",   key: "fgPct" },
  { label: "EFF",   key: "efficiencyRating" },
];

const TOT_TABS: { label: string; key: TotalsSortKey }[] = [
  { label: "PTS",   key: "totalPts" },
  { label: "REB",   key: "totalReb" },
  { label: "AST",   key: "totalAst" },
  { label: "BLK",   key: "totalBlk" },
  { label: "OREB",  key: "totalOreb" },
  { label: "DREB",  key: "totalDreb" },
  { label: "FGM",   key: "totalFgm" },
  { label: "FGA",   key: "totalFga" },
  { label: "FG%",   key: "fgPct" },
  { label: "STL",   key: "totalStl" },
  { label: "DUNKS", key: "totalDunks" },
  { label: "AIR",   key: "totalAirballs" },
  { label: "GP",    key: "gamesPlayed" },
];

const RANK_CLASS = ["espn-rank-gold", "espn-rank-silver", "espn-rank-bronze"];

function RankBadge({ i }: { i: number }) {
  return (
    <span className={`w-5 h-5 rounded text-[9px] font-heading font-black flex items-center justify-center ${RANK_CLASS[i] ?? "espn-rank-plain"}`}>
      {i + 1}
    </span>
  );
}

function thCls(active: boolean) {
  return `py-2 px-2 text-center ${active ? "text-[#C8102E]" : ""}`;
}

function tdCls(active: boolean) {
  return `py-2 px-2 text-center font-heading font-bold ${active ? "text-[#C8102E]" : "text-white"}`;
}

export function PlayersTable({ players }: { players: PlayerRow[] }) {
  const [view, setView] = useState<"perGame" | "totals">("perGame");
  const [pgSort, setPgSort] = useState<PerGameSortKey>("ppg");
  const [totSort, setTotSort] = useState<TotalsSortKey>("totalPts");

  const sortedPg = [...players].sort((a, b) => b[pgSort] - a[pgSort]);
  const sortedTot = [...players].sort((a, b) => b[totSort] - a[totSort]);

  const sorted = view === "perGame" ? sortedPg : sortedTot;

  return (
    <div>
      {/* View switcher */}
      <div className="flex gap-2 mb-4">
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

      {/* Stat sort tabs */}
      <div className="flex flex-wrap gap-1 mb-4 border-b border-[#1e2230]">
        {view === "perGame"
          ? PG_TABS.map(({ label, key }) => (
              <button
                key={key}
                onClick={() => setPgSort(key)}
                className={`text-[11px] font-heading font-bold tracking-widest px-3 pb-2 transition-colors ${
                  pgSort === key ? "text-white border-b-2 border-[#1B4FA8]" : "text-muted hover:text-white"
                }`}
              >
                {label}
              </button>
            ))
          : TOT_TABS.map(({ label, key }) => (
              <button
                key={key}
                onClick={() => setTotSort(key)}
                className={`text-[11px] font-heading font-bold tracking-widest px-3 pb-2 transition-colors ${
                  totSort === key ? "text-white border-b-2 border-[#1B4FA8]" : "text-muted hover:text-white"
                }`}
              >
                {label}
              </button>
            ))}
      </div>

      <div className="overflow-x-auto">
        {view === "perGame" ? (
          <table className="w-full font-body text-sm min-w-[1200px]">
            <thead>
              <tr className="bg-[#0d0f14] text-[9px] uppercase tracking-widest text-muted">
                <th className="py-2 px-2 text-left w-7">RK</th>
                <th className="py-2 px-1 w-8" />
                <th className="py-2 px-3 text-left">PLAYER</th>
                <th className="py-2 px-3 text-left">TEAM</th>
                <th className="py-2 px-2 text-center">GP</th>
                <th className={thCls(pgSort === "ppg")}>PPG</th>
                <th className={thCls(pgSort === "rpg")}>RPG</th>
                <th className={thCls(pgSort === "apg")}>APG</th>
                <th className={thCls(pgSort === "bpg")}>BPG</th>
                <th className={thCls(pgSort === "orpg")}>OREB</th>
                <th className={thCls(pgSort === "drpg")}>DREB</th>
                <th className={thCls(pgSort === "fgmPg")}>FGM</th>
                <th className={thCls(pgSort === "fgaPg")}>FGA</th>
                <th className={thCls(pgSort === "fgPct")}>FG%</th>
                <th className={thCls(pgSort === "spg")}>SPG</th>
                <th className={thCls(pgSort === "dpg")}>DUNKS</th>
                <th className={thCls(pgSort === "abpg")}>AIR</th>
                <th className={thCls(pgSort === "efficiencyRating")}>EFF</th>
              </tr>
            </thead>
            <tbody>
              {sortedPg.map((p, i) => (
                <tr key={p.id} className="border-b border-[#1e2230]/50 hover:bg-[#1c2029] transition-colors">
                  <td className="py-2 px-2"><RankBadge i={i} /></td>
                  <td className="py-2 px-1"><PlayerAvatar headshotUrl={p.headshotUrl} name={p.name} size={28} /></td>
                  <td className="py-2 px-3 font-heading font-bold text-white whitespace-nowrap">
                    <Link href={`/players/${p.id}`} className="hover:text-[#1B4FA8] transition-colors">{p.name}</Link>
                  </td>
                  <td className="py-2 px-3 whitespace-nowrap">
                    <div className="flex items-center gap-1.5">
                      <TeamLogo logoUrl={p.team.logoUrl} name={p.team.name} size={16} />
                      <span className="text-muted text-xs">{p.team.name}</span>
                    </div>
                  </td>
                  <td className="py-2 px-2 text-center text-muted">{p.gamesPlayed}</td>
                  <td className={tdCls(pgSort === "ppg")}>{p.ppg.toFixed(1)}</td>
                  <td className={tdCls(pgSort === "rpg")}>{p.rpg.toFixed(1)}</td>
                  <td className={tdCls(pgSort === "apg")}>{p.apg.toFixed(1)}</td>
                  <td className={tdCls(pgSort === "bpg")}>{p.bpg.toFixed(1)}</td>
                  <td className={tdCls(pgSort === "orpg")}>{p.orpg.toFixed(1)}</td>
                  <td className={tdCls(pgSort === "drpg")}>{p.drpg.toFixed(1)}</td>
                  <td className={tdCls(pgSort === "fgmPg")}>{p.fgmPg.toFixed(1)}</td>
                  <td className={tdCls(pgSort === "fgaPg")}>{p.fgaPg.toFixed(1)}</td>
                  <td className={tdCls(pgSort === "fgPct")}>{p.fgPct.toFixed(1)}%</td>
                  <td className={tdCls(pgSort === "spg")}>{p.spg.toFixed(1)}</td>
                  <td className={tdCls(pgSort === "dpg")}>{p.dpg.toFixed(1)}</td>
                  <td className={tdCls(pgSort === "abpg")}>{p.abpg.toFixed(1)}</td>
                  <td className={tdCls(pgSort === "efficiencyRating")}>{p.efficiencyRating.toFixed(1)}</td>
                </tr>
              ))}
              {sortedPg.length === 0 && (
                <tr><td colSpan={18} className="py-8 text-center text-muted text-xs">No player stats recorded yet</td></tr>
              )}
            </tbody>
          </table>
        ) : (
          <table className="w-full font-body text-sm min-w-[1000px]">
            <thead>
              <tr className="bg-[#0d0f14] text-[9px] uppercase tracking-widest text-muted">
                <th className="py-2 px-2 text-left w-7">RK</th>
                <th className="py-2 px-1 w-8" />
                <th className="py-2 px-3 text-left">PLAYER</th>
                <th className="py-2 px-3 text-left">TEAM</th>
                <th className={thCls(totSort === "gamesPlayed")}>GP</th>
                <th className={thCls(totSort === "totalPts")}>PTS</th>
                <th className={thCls(totSort === "totalReb")}>REB</th>
                <th className={thCls(totSort === "totalAst")}>AST</th>
                <th className={thCls(totSort === "totalBlk")}>BLK</th>
                <th className={thCls(totSort === "totalOreb")}>OREB</th>
                <th className={thCls(totSort === "totalDreb")}>DREB</th>
                <th className={thCls(totSort === "totalFgm")}>FGM</th>
                <th className={thCls(totSort === "totalFga")}>FGA</th>
                <th className={thCls(totSort === "fgPct")}>FG%</th>
                <th className={thCls(totSort === "totalStl")}>STL</th>
                <th className={thCls(totSort === "totalDunks")}>DUNKS</th>
                <th className={thCls(totSort === "totalAirballs")}>AIR</th>
              </tr>
            </thead>
            <tbody>
              {sortedTot.map((p, i) => (
                <tr key={p.id} className="border-b border-[#1e2230]/50 hover:bg-[#1c2029] transition-colors">
                  <td className="py-2 px-2"><RankBadge i={i} /></td>
                  <td className="py-2 px-1"><PlayerAvatar headshotUrl={p.headshotUrl} name={p.name} size={28} /></td>
                  <td className="py-2 px-3 font-heading font-bold text-white whitespace-nowrap">
                    <Link href={`/players/${p.id}`} className="hover:text-[#1B4FA8] transition-colors">{p.name}</Link>
                  </td>
                  <td className="py-2 px-3 whitespace-nowrap">
                    <div className="flex items-center gap-1.5">
                      <TeamLogo logoUrl={p.team.logoUrl} name={p.team.name} size={16} />
                      <span className="text-muted text-xs">{p.team.name}</span>
                    </div>
                  </td>
                  <td className={tdCls(totSort === "gamesPlayed")}>{p.gamesPlayed}</td>
                  <td className={tdCls(totSort === "totalPts")}>{p.totalPts}</td>
                  <td className={tdCls(totSort === "totalReb")}>{p.totalReb}</td>
                  <td className={tdCls(totSort === "totalAst")}>{p.totalAst}</td>
                  <td className={tdCls(totSort === "totalBlk")}>{p.totalBlk}</td>
                  <td className={tdCls(totSort === "totalOreb")}>{p.totalOreb}</td>
                  <td className={tdCls(totSort === "totalDreb")}>{p.totalDreb}</td>
                  <td className={tdCls(totSort === "totalFgm")}>{p.totalFgm}</td>
                  <td className={tdCls(totSort === "totalFga")}>{p.totalFga}</td>
                  <td className={tdCls(totSort === "fgPct")}>{p.fgPct.toFixed(1)}%</td>
                  <td className={tdCls(totSort === "totalStl")}>{p.totalStl}</td>
                  <td className={tdCls(totSort === "totalDunks")}>{p.totalDunks}</td>
                  <td className={tdCls(totSort === "totalAirballs")}>{p.totalAirballs}</td>
                </tr>
              ))}
              {sortedTot.length === 0 && (
                <tr><td colSpan={17} className="py-8 text-center text-muted text-xs">No player stats recorded yet</td></tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
