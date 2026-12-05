import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const existing = await prisma.game.findUnique({ where: { id: params.id } });
  if (!existing) {
    return NextResponse.json({ error: "Game not found" }, { status: 404 });
  }
  if (existing.status !== "FINAL") {
    return NextResponse.json(
      { error: "Game does not have a final score to delete" },
      { status: 400 }
    );
  }

  const oldHome = existing.homeScore ?? 0;
  const oldAway = existing.awayScore ?? 0;
  const oldHomeWon = oldHome > oldAway;

  await prisma.$transaction([
    prisma.team.update({
      where: { id: existing.homeTeamId },
      data: {
        wins: { decrement: oldHomeWon ? 1 : 0 },
        losses: { decrement: oldHomeWon ? 0 : 1 },
        pointsFor: { decrement: oldHome },
        pointsAgainst: { decrement: oldAway },
      },
    }),
    prisma.team.update({
      where: { id: existing.awayTeamId },
      data: {
        wins: { decrement: oldHomeWon ? 0 : 1 },
        losses: { decrement: oldHomeWon ? 1 : 0 },
        pointsFor: { decrement: oldAway },
        pointsAgainst: { decrement: oldHome },
      },
    }),
    prisma.game.update({
      where: { id: params.id },
      data: { homeScore: null, awayScore: null, status: "SCHEDULED" },
    }),
  ]);

  return NextResponse.json({ ok: true });
}
