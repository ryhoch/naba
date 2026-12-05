"use client";

import TeamLogo from "@/components/TeamLogo";

type TeamRef = {
  id: string;
  name: string;
  abbreviation: string | null;
  logoUrl: string | null;
} | null;

type PlayoffGame = {
  id: string;
  gameNumber: number;
  team1Score: number | null;
  team2Score: number | null;
};

type Series = {
  id: string;
  round: number;
  seriesIndex: number;
  seriesType: string;
  team1Id: string | null;
  team2Id: string | null;
  team1Seed: number | null;
  team2Seed: number | null;
  team1Wins: number;
  team2Wins: number;
  winnerId: string | null;
  team1: TeamRef;
  team2: TeamRef;
  winner: { id: string } | null;
  games: PlayoffGame[];
};

const ROUND_LABELS: Record<number, string> = {
  1: "Play-In",
  2: "Quarterfinals",
  3: "Semifinals",
  4: "Championship",
};

function TeamRow({
  team,
  seed,
  wins,
  isWinner,
  isEliminated,
}: {
  team: TeamRef;
  seed: number | null;
  wins: number;
  isWinner: boolean;
  isEliminated: boolean;
}) {
  const name = team?.name ?? "TBD";
  const abbr = team?.abbreviation ?? "TBD";

  return (
    <div
      className={`flex items-center gap-2 px-3 py-2 transition-colors ${
        isWinner
          ? "bg-[#1B4FA8]/20 border-l-2 border-[#1B4FA8]"
          : isEliminated
          ? "opacity-40"
          : "border-l-2 border-transparent"
      }`}
    >
      {seed !== null && (
        <span className="text-[10px] font-heading font-bold text-muted w-3 shrink-0 tabular-nums">
          {seed}.
        </span>
      )}
      {team ? (
        <TeamLogo logoUrl={team.logoUrl} name={name} size={18} />
      ) : (
        <div className="w-[18px] h-[18px] rounded-full bg-[#1e2230] shrink-0" />
      )}
      <span
        className={`font-heading font-bold text-sm flex-1 truncate ${
          isWinner ? "text-white" : team ? "text-white/80" : "text-muted"
        }`}
      >
        {name === "TBD" ? (
          <span className="text-muted italic text-xs">TBD</span>
        ) : (
          abbr || name
        )}
      </span>
      {wins > 0 && (
        <span
          className={`font-heading font-black text-sm shrink-0 ${
            isWinner ? "text-[#1B4FA8]" : "text-white"
          }`}
        >
          {wins}
        </span>
      )}
    </div>
  );
}

function SeriesCard({ s }: { s: Series }) {
  const isComplete = !!s.winnerId;
  const team1Won = isComplete && s.winnerId === s.team1Id;
  const team2Won = isComplete && s.winnerId === s.team2Id;

  const scoreStr =
    s.team1Wins > 0 || s.team2Wins > 0
      ? `${s.team1Wins}-${s.team2Wins}`
      : null;

  return (
    <div className="bg-[#0F1E35] border border-white/15 rounded-sm overflow-hidden min-w-[160px] max-w-[200px] w-full shadow-[0_0_0_1px_rgba(0,0,0,0.2)]">
      <div className="px-3 py-1 border-b border-white/15 flex items-center justify-between">
        <span className="text-[9px] font-heading tracking-widest text-muted uppercase">
          {s.seriesType}
        </span>
        {scoreStr && (
          <span className="text-[10px] font-heading font-bold text-white">
            {scoreStr}
          </span>
        )}
      </div>
      <TeamRow
        team={s.team1}
        seed={s.team1Seed}
        wins={s.team1Wins}
        isWinner={team1Won}
        isEliminated={team2Won}
      />
      <div className="h-px bg-white/15 mx-2" />
      <TeamRow
        team={s.team2}
        seed={s.team2Seed}
        wins={s.team2Wins}
        isWinner={team2Won}
        isEliminated={team1Won}
      />
    </div>
  );
}

// Draws an SVG between two columns connecting parent series to child
function BracketConnectors({
  parentCount,
  childCount,
  cardH,
  cardGap,
  groupGap,
  svgW = 32,
}: {
  parentCount: number;
  childCount: number;
  cardH: number;
  cardGap: number;
  groupGap: number;
  svgW?: number;
}) {
  // Each child connects to 2 parents (parentCount = childCount * 2)
  const lines: React.ReactNode[] = [];

  // Total height = childCount * cardH + (childCount - 1) * groupGap
  const totalH = childCount * cardH + Math.max(0, childCount - 1) * groupGap;

  for (let ci = 0; ci < childCount; ci++) {
    // Child card vertical center (children are spaced by groupGap)
    const childY = ci * (cardH + groupGap) + cardH / 2;

    // Two parent cards above and below the child midpoint
    // Parents are spaced by cardGap within each pair
    const parentPairH = cardH * 2 + cardGap;
    const pairStart = ci * (parentPairH + groupGap);
    const p1Y = pairStart + cardH / 2;
    const p2Y = pairStart + cardH + cardGap + cardH / 2;
    const midX = svgW / 2;

    lines.push(
      <g key={ci}>
        {/* Line from parent 1 right edge to midX */}
        <line x1={0} y1={p1Y} x2={midX} y2={p1Y} stroke="#3a4155" strokeWidth={2} />
        {/* Line from parent 2 right edge to midX */}
        <line x1={0} y1={p2Y} x2={midX} y2={p2Y} stroke="#3a4155" strokeWidth={2} />
        {/* Vertical connector at midX */}
        <line x1={midX} y1={p1Y} x2={midX} y2={p2Y} stroke="#3a4155" strokeWidth={2} />
        {/* Line from midX to child */}
        <line x1={midX} y1={childY} x2={svgW} y2={childY} stroke="#3a4155" strokeWidth={2} />
      </g>
    );
  }

  return (
    <svg width={svgW} height={totalH} style={{ overflow: "visible", display: "block" }}>
      {lines}
    </svg>
  );
}

export function PlayoffBracket({ series }: { series: Series[] }) {
  const byRound: Record<number, Series[]> = {};
  for (const s of series) {
    if (!byRound[s.round]) byRound[s.round] = [];
    byRound[s.round].push(s);
  }
  const rounds = Object.keys(byRound)
    .map(Number)
    .sort((a, b) => a - b);

  // Layout constants (px)
  const CARD_H = 78; // height of each series card
  const CARD_GAP = 10; // gap between the 2 cards within a bracket pair
  const GROUP_GAP = 40; // gap between bracket groups in the same column

  return (
    <div className="w-full overflow-x-auto pb-4">
      {/* Mobile: vertical stack */}
      <div className="flex flex-col gap-8 md:hidden">
        {rounds.map((round) => (
          <div key={round}>
            <p className="espn-section-header mb-3">{ROUND_LABELS[round] ?? `Round ${round}`}</p>
            <div className="flex flex-col gap-3">
              {byRound[round].map((s) => (
                <SeriesCard key={s.id} s={s} />
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Desktop: side-by-side columns */}
      <div className="hidden md:block">
        <div className="flex items-start gap-0">
          {rounds.map((round, ri) => {
            const roundSeries = byRound[round];
            const nextRound = rounds[ri + 1];
            const nextCount = nextRound ? byRound[nextRound].length : 0;
            const showConnector = nextCount > 0 && roundSeries.length > nextCount;

            // Compute column alignment padding so pairs are vertically centered
            // with the next round's cards
            return (
              <div key={round} className="flex items-start">
                {/* Round column */}
                <div className="flex flex-col" style={{ minWidth: 200 }}>
                  <p className="text-[10px] font-heading tracking-widest text-muted uppercase mb-3 text-center">
                    {ROUND_LABELS[round] ?? `Round ${round}`}
                  </p>

                  {/* For rounds with bracket pairs, group the cards */}
                  {round < 4 ? (
                    <div className="flex flex-col" style={{ gap: GROUP_GAP }}>
                      {roundSeries.map((s, si) => {
                        // Add extra top padding for cards that align with a pair
                        const isTopOfPair = round === 1 && si % 2 === 0;
                        const pairOffset =
                          round === 1
                            ? si === 0
                              ? (CARD_H + CARD_GAP) / 2
                              : 0
                            : 0;
                        return (
                          <div key={s.id} style={{ marginTop: si === 0 ? pairOffset : 0 }}>
                            <SeriesCard s={s} />
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    // Championship — center it
                    <div className="flex flex-col items-center justify-center" style={{ paddingTop: (CARD_H + CARD_GAP) * 1.5 }}>
                      {roundSeries.map((s) => (
                        <SeriesCard key={s.id} s={s} />
                      ))}
                    </div>
                  )}
                </div>

                {/* SVG connector to next round */}
                {showConnector && (
                  <div className="shrink-0 mt-8" style={{ paddingTop: 24 }}>
                    <BracketConnectors
                      parentCount={roundSeries.length}
                      childCount={nextCount}
                      cardH={CARD_H}
                      cardGap={CARD_GAP}
                      groupGap={GROUP_GAP}
                      svgW={36}
                    />
                  </div>
                )}

                {/* Simple horizontal line for championship side */}
                {!showConnector && nextCount > 0 && (
                  <div className="shrink-0 flex items-center" style={{ height: CARD_H + 32, paddingTop: 24 }}>
                    <svg width={36} height={CARD_H} style={{ overflow: "visible" }}>
                      <line
                        x1={0}
                        y1={CARD_H / 2}
                        x2={36}
                        y2={CARD_H / 2}
                        stroke="#3a4155"
                        strokeWidth={2}
                      />
                    </svg>
                  </div>
                )}

                {/* Champion plaque at the end of the bracket */}
                {ri === rounds.length - 1 && (() => {
                  const finalSeries = roundSeries[0];
                  const championName = finalSeries?.winner
                    ? (finalSeries.winnerId === finalSeries.team1Id
                        ? finalSeries.team1
                        : finalSeries.team2)?.name
                    : null;
                  return (
                    <div
                      className="shrink-0 flex items-center"
                      style={{ height: CARD_H + 32, paddingTop: 24 }}
                    >
                      <svg width={36} height={CARD_H} style={{ overflow: "visible" }}>
                        <line
                          x1={0}
                          y1={CARD_H / 2}
                          x2={36}
                          y2={CARD_H / 2}
                          stroke="#3a4155"
                          strokeWidth={2}
                        />
                      </svg>
                      <div className="border border-white/15 rounded-sm bg-[#0F1E35] px-4 py-3 min-w-[160px] text-center">
                        <p className="text-[9px] font-heading tracking-widest text-muted uppercase mb-1">
                          Champion
                        </p>
                        <p className="font-heading font-black text-sm text-white truncate">
                          {championName ?? "TBD"}
                        </p>
                      </div>
                    </div>
                  );
                })()}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
