import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { format } from "date-fns";
import { BoxScoreClient } from "@/components/BoxScoreClient";
import TeamLogo from "@/components/TeamLogo";

export const dynamic = "force-dynamic";

export default async function GameDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const game = await prisma.game.findUnique({
    where: { id: params.id },
    include: {
      homeTeam: true,
      awayTeam: true,
      playerStats: {
        include: {
          player: {
            select: {
              id: true,
              name: true,
              teamId: true,
              jerseyNumber: true,
              position: true,
            },
          },
        },
        orderBy: { points: "desc" },
      },
    },
  });

  if (!game) notFound();

  const homeWon = (game.homeScore ?? 0) > (game.awayScore ?? 0);

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      {/* Matchup header */}
      <div className="espn-card p-6 mb-6">
        <div className="flex items-center justify-center gap-6">
          {/* Away */}
          <Link href={`/teams/${game.awayTeam.id}`} className="text-center flex flex-col items-center gap-2 hover:opacity-80 transition-opacity">
            <TeamLogo logoUrl={game.awayTeam.logoUrl} name={game.awayTeam.name} size={48} />
            <p className="font-heading font-black text-lg text-white">{game.awayTeam.name}</p>
          </Link>

          <div className="flex items-center gap-4">
            <span
              className={`font-heading font-black text-6xl ${
                !homeWon ? "text-white" : "text-muted"
              }`}
            >
              {game.awayScore ?? "—"}
            </span>
            <span className="text-muted text-2xl font-light">–</span>
            <span
              className={`font-heading font-black text-6xl ${
                homeWon ? "text-white" : "text-muted"
              }`}
            >
              {game.homeScore ?? "—"}
            </span>
          </div>

          {/* Home */}
          <Link href={`/teams/${game.homeTeam.id}`} className="text-center flex flex-col items-center gap-2 hover:opacity-80 transition-opacity">
            <TeamLogo logoUrl={game.homeTeam.logoUrl} name={game.homeTeam.name} size={48} />
            <p className="font-heading font-black text-lg text-white">{game.homeTeam.name}</p>
          </Link>
        </div>

        <div className="flex items-center justify-center gap-4 mt-3">
          {game.status === "FINAL" && (
            <span className="bg-[#1e2230] text-muted text-[9px] px-2 py-0.5 rounded font-heading font-bold tracking-widest">
              FINAL
            </span>
          )}
          {game.playedAt && (
            <span className="text-muted text-[10px]">
              {format(new Date(game.playedAt), "EEEE, MMMM d, yyyy")}
            </span>
          )}
          {game.week && (
            <span className="text-muted text-[10px]">Week {game.week}</span>
          )}
        </div>
      </div>

      {/* Box score */}
      <p className="espn-section-header mb-3">Box Score</p>
      <div className="espn-card p-4">
        <BoxScoreClient
          homeTeam={{
            id: game.homeTeam.id,
            name: game.homeTeam.name,
            abbreviation: game.homeTeam.abbreviation ?? game.homeTeam.name.slice(0, 3).toUpperCase(),
          }}
          awayTeam={{
            id: game.awayTeam.id,
            name: game.awayTeam.name,
            abbreviation: game.awayTeam.abbreviation ?? game.awayTeam.name.slice(0, 3).toUpperCase(),
          }}
          playerStats={game.playerStats}
        />
      </div>
    </div>
  );
}
