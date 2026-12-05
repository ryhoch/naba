import { prisma } from "@/lib/prisma";
import { PlayoffBracket } from "@/components/PlayoffBracket";

export const dynamic = "force-dynamic";

export default async function PlayoffsPage() {
  const series = await prisma.playoffSeries.findMany({
    where: { season: "Season VI" },
    include: {
      team1: { select: { id: true, name: true, abbreviation: true, logoUrl: true } },
      team2: { select: { id: true, name: true, abbreviation: true, logoUrl: true } },
      winner: { select: { id: true } },
      games: { orderBy: { gameNumber: "asc" } },
    },
    orderBy: [{ round: "asc" }, { seriesIndex: "asc" }],
  });

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <h1 className="font-heading font-black text-3xl text-white mb-1">
        SEASON VI PLAYOFFS
      </h1>
      <p className="text-muted text-sm mb-8">
        Division A · Division B · Championship
      </p>

      {series.length === 0 ? (
        <div className="espn-card p-12 text-center">
          <p className="text-muted text-sm">
            Playoff bracket not yet initialized.
          </p>
        </div>
      ) : (
        <PlayoffBracket series={series} />
      )}
    </div>
  );
}
