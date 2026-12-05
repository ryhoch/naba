import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { format } from "date-fns";
import TeamLogo from "@/components/TeamLogo";

export const dynamic = "force-dynamic";

export default async function GamesPage() {
  const [finalGames, scheduledGames] = await Promise.all([
    prisma.game.findMany({
      where: { status: "FINAL" },
      include: {
        homeTeam: { select: { id: true, name: true, logoUrl: true } },
        awayTeam: { select: { id: true, name: true, logoUrl: true } },
      },
      orderBy: { playedAt: "desc" },
    }),
    prisma.game.findMany({
      where: { status: "SCHEDULED" },
      include: {
        homeTeam: { select: { id: true, name: true, logoUrl: true } },
        awayTeam: { select: { id: true, name: true, logoUrl: true } },
      },
      orderBy: { playedAt: "asc" },
    }),
  ]);

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-10">
      {/* Final games */}
      <div>
        <p className="espn-section-header mb-4">Final</p>
        {finalGames.length === 0 ? (
          <p className="text-muted text-sm">No completed games yet</p>
        ) : (
          <div className="space-y-2">
            {finalGames.map((g) => {
              const homeWon = (g.homeScore ?? 0) > (g.awayScore ?? 0);
              return (
                <Link
                  key={g.id}
                  href={`/games/${g.id}`}
                  className="espn-card p-3 block hover:bg-[#1c2029] transition-colors"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-muted text-[10px]">
                      {g.playedAt
                        ? format(new Date(g.playedAt), "MMM d, yyyy")
                        : "—"}
                      {g.week ? ` · Week ${g.week}` : ""}
                    </span>
                    <span className="bg-[#1e2230] text-muted text-[9px] px-1.5 py-0.5 rounded font-heading font-bold tracking-widest">
                      FINAL
                    </span>
                  </div>
                  <div className="flex items-center gap-2 py-1">
                    <span
                      className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                        !homeWon ? "bg-green-400" : "bg-red-500"
                      }`}
                    />
                    <TeamLogo logoUrl={g.awayTeam.logoUrl} name={g.awayTeam.name} size={16} />
                    <Link href={`/teams/${g.awayTeam.id}`} className={`font-heading font-semibold text-sm flex-1 hover:opacity-80 transition-opacity ${!homeWon ? "text-white" : "text-muted"}`}>
                      {g.awayTeam.name}
                    </Link>
                    <span
                      className={`font-heading font-black text-lg ${
                        !homeWon ? "text-white" : "text-muted"
                      }`}
                    >
                      {g.awayScore}
                    </span>
                  </div>
                  <div className="border-t border-[#1e2230]/30" />
                  <div className="flex items-center gap-2 py-1">
                    <span
                      className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                        homeWon ? "bg-green-400" : "bg-red-500"
                      }`}
                    />
                    <TeamLogo logoUrl={g.homeTeam.logoUrl} name={g.homeTeam.name} size={16} />
                    <Link href={`/teams/${g.homeTeam.id}`} className={`font-heading font-semibold text-sm flex-1 hover:opacity-80 transition-opacity ${homeWon ? "text-white" : "text-muted"}`}>
                      {g.homeTeam.name}
                    </Link>
                    <span
                      className={`font-heading font-black text-lg ${
                        homeWon ? "text-white" : "text-muted"
                      }`}
                    >
                      {g.homeScore}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {/* Scheduled games */}
      <div>
        <p className="espn-section-header mb-4">Upcoming</p>
        {scheduledGames.length === 0 ? (
          <p className="text-muted text-sm">No upcoming games scheduled</p>
        ) : (
          <div className="space-y-2">
            {scheduledGames.map((g) => (
              <div key={g.id} className="espn-card p-3">
                <div className="flex items-center gap-3">
                  <TeamLogo logoUrl={g.awayTeam.logoUrl} name={g.awayTeam.name} size={20} />
                  <Link href={`/teams/${g.awayTeam.id}`} className="font-heading font-bold text-white text-sm hover:opacity-80 transition-opacity">
                    {g.awayTeam.name}
                  </Link>
                  <span className="text-muted text-xs">vs</span>
                  <TeamLogo logoUrl={g.homeTeam.logoUrl} name={g.homeTeam.name} size={20} />
                  <Link href={`/teams/${g.homeTeam.id}`} className="font-heading font-bold text-white text-sm hover:opacity-80 transition-opacity">
                    {g.homeTeam.name}
                  </Link>
                  <span className="flex-1" />
                  <span className="text-muted text-xs">
                    {g.playedAt
                      ? format(new Date(g.playedAt), "MMM d, yyyy")
                      : g.week
                      ? `Week ${g.week}`
                      : "TBD"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
