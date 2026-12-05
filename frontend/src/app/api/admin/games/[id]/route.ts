import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const UpdateGameSchema = z.object({
  homeTeamId: z.string().optional(),
  awayTeamId: z.string().optional(),
  homeScore: z.number().int().min(0).nullable().optional(),
  awayScore: z.number().int().min(0).nullable().optional(),
  playedAt: z.string().nullable().optional(),
  week: z.number().int().nullable().optional(),
  status: z.enum(["SCHEDULED", "FINAL"]).optional(),
  season: z.string().optional(),
});

export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const body = await req.json();
  const parsed = UpdateGameSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const existing = await prisma.game.findUnique({
    where: { id: params.id },
    include: { homeTeam: true, awayTeam: true },
  });
  if (!existing) {
    return NextResponse.json({ error: "Game not found" }, { status: 404 });
  }

  const isScoreChange =
    existing.status === "FINAL" &&
    (parsed.data.homeScore !== undefined || parsed.data.awayScore !== undefined);

  if (isScoreChange) {
    const oldHome = existing.homeScore ?? 0;
    const oldAway = existing.awayScore ?? 0;
    const newHome = parsed.data.homeScore ?? oldHome;
    const newAway = parsed.data.awayScore ?? oldAway;
    const oldHomeWon = oldHome > oldAway;
    const newHomeWon = newHome > newAway;

    await Promise.all([
      prisma.team.update({
        where: { id: existing.homeTeamId },
        data: {
          wins: { increment: (newHomeWon ? 1 : 0) - (oldHomeWon ? 1 : 0) },
          losses: { increment: (newHomeWon ? 0 : 1) - (oldHomeWon ? 0 : 1) },
          pointsFor: { increment: newHome - oldHome },
          pointsAgainst: { increment: newAway - oldAway },
        },
      }),
      prisma.team.update({
        where: { id: existing.awayTeamId },
        data: {
          wins: { increment: (newHomeWon ? 0 : 1) - (oldHomeWon ? 0 : 1) },
          losses: { increment: (newHomeWon ? 1 : 0) - (oldHomeWon ? 1 : 0) },
          pointsFor: { increment: newAway - oldAway },
          pointsAgainst: { increment: newHome - oldHome },
        },
      }),
    ]);
  }

  const data: Record<string, unknown> = {};
  if (parsed.data.homeTeamId !== undefined) data.homeTeamId = parsed.data.homeTeamId;
  if (parsed.data.awayTeamId !== undefined) data.awayTeamId = parsed.data.awayTeamId;
  if (parsed.data.homeScore !== undefined) data.homeScore = parsed.data.homeScore;
  if (parsed.data.awayScore !== undefined) data.awayScore = parsed.data.awayScore;
  if (parsed.data.status !== undefined) data.status = parsed.data.status;
  if (parsed.data.week !== undefined) data.week = parsed.data.week;
  if (parsed.data.season !== undefined) data.season = parsed.data.season;
  if (parsed.data.playedAt !== undefined)
    data.playedAt = parsed.data.playedAt ? new Date(parsed.data.playedAt) : null;

  const game = await prisma.game.update({
    where: { id: params.id },
    data,
    include: { homeTeam: true, awayTeam: true },
  });

  return NextResponse.json({
    id: game.id,
    homeTeamId: game.homeTeamId,
    awayTeamId: game.awayTeamId,
    homeScore: game.homeScore,
    awayScore: game.awayScore,
    playedAt: game.playedAt?.toISOString() ?? null,
    status: game.status,
    week: game.week,
    season: game.season,
    createdAt: game.createdAt.toISOString(),
    homeTeam: game.homeTeam,
    awayTeam: game.awayTeam,
  });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const existing = await prisma.game.findUnique({ where: { id: params.id } });
  if (!existing) {
    return NextResponse.json({ error: "Game not found" }, { status: 404 });
  }
  if (existing.status !== "SCHEDULED") {
    return NextResponse.json(
      { error: "Cannot delete a completed game" },
      { status: 400 }
    );
  }
  await prisma.playerGameStat.deleteMany({ where: { gameId: params.id } });
  await prisma.game.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
