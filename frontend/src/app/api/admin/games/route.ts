import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";

export const dynamic = "force-dynamic";

const CreateGameSchema = z.object({
  homeTeamId: z.string(),
  awayTeamId: z.string(),
  status: z.enum(["SCHEDULED", "FINAL"]).default("FINAL"),
  homeScore: z.number().int().min(0).optional(),
  awayScore: z.number().int().min(0).optional(),
  playedAt: z.string().optional(),
  week: z.number().int().optional(),
  season: z.string().optional(),
});

const UpdateScoreSchema = z.object({
  gameId: z.string(),
  homeScore: z.number().int().min(0),
  awayScore: z.number().int().min(0),
  status: z.literal("FINAL"),
});

type GameWithTeams = Prisma.GameGetPayload<{
  include: { homeTeam: true; awayTeam: true };
}>;

function serializeGame(g: GameWithTeams) {
  return {
    id: g.id,
    homeTeamId: g.homeTeamId,
    awayTeamId: g.awayTeamId,
    homeScore: g.homeScore,
    awayScore: g.awayScore,
    playedAt: g.playedAt?.toISOString() ?? null,
    status: g.status,
    week: g.week,
    season: g.season,
    createdAt: g.createdAt.toISOString(),
    homeTeam: g.homeTeam,
    awayTeam: g.awayTeam,
  };
}

export async function GET() {
  const games = await prisma.game.findMany({
    include: { homeTeam: true, awayTeam: true },
    orderBy: [{ week: "asc" }, { createdAt: "asc" }],
  });
  return NextResponse.json(games.map(serializeGame));
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const parsed = CreateGameSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { homeTeamId, awayTeamId, status, homeScore, awayScore, playedAt, week, season } = parsed.data;

  if (homeTeamId === awayTeamId) {
    return NextResponse.json({ error: "Teams must be different" }, { status: 400 });
  }

  if (status === "FINAL" && (homeScore === undefined || awayScore === undefined)) {
    return NextResponse.json({ error: "homeScore and awayScore required for FINAL games" }, { status: 400 });
  }

  const [homeTeam, awayTeam] = await Promise.all([
    prisma.team.findUnique({ where: { id: homeTeamId } }),
    prisma.team.findUnique({ where: { id: awayTeamId } }),
  ]);

  if (!homeTeam || !awayTeam) {
    return NextResponse.json({ error: "Team not found" }, { status: 404 });
  }

  const game = await prisma.game.create({
    data: {
      homeTeamId,
      awayTeamId,
      homeScore: status === "FINAL" ? homeScore : null,
      awayScore: status === "FINAL" ? awayScore : null,
      status,
      playedAt: playedAt ? new Date(playedAt) : status === "FINAL" ? new Date() : null,
      week: week ?? null,
      season: season ?? "Season VI",
    },
    include: { homeTeam: true, awayTeam: true },
  });

  if (status === "FINAL" && homeScore !== undefined && awayScore !== undefined) {
    const homeWon = homeScore > awayScore;
    await Promise.all([
      prisma.team.update({
        where: { id: homeTeamId },
        data: {
          wins: { increment: homeWon ? 1 : 0 },
          losses: { increment: homeWon ? 0 : 1 },
          pointsFor: { increment: homeScore },
          pointsAgainst: { increment: awayScore },
        },
      }),
      prisma.team.update({
        where: { id: awayTeamId },
        data: {
          wins: { increment: homeWon ? 0 : 1 },
          losses: { increment: homeWon ? 1 : 0 },
          pointsFor: { increment: awayScore },
          pointsAgainst: { increment: homeScore },
        },
      }),
    ]);
  }

  return NextResponse.json(
    serializeGame(game),
    { status: 201 }
  );
}

export async function PUT(req: NextRequest) {
  const body = await req.json();
  const parsed = UpdateScoreSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { gameId, homeScore, awayScore } = parsed.data;

  const existing = await prisma.game.findUnique({
    where: { id: gameId },
    include: { homeTeam: true, awayTeam: true },
  });

  if (!existing) {
    return NextResponse.json({ error: "Game not found" }, { status: 404 });
  }

  const game = await prisma.game.update({
    where: { id: gameId },
    data: {
      homeScore,
      awayScore,
      status: "FINAL",
      playedAt: new Date(),
    },
    include: { homeTeam: true, awayTeam: true },
  });

  // Update win/loss records (only if not a tie)
  if (homeScore !== awayScore) {
    const homeWon = homeScore > awayScore;
    await Promise.all([
      prisma.team.update({
        where: { id: existing.homeTeamId },
        data: {
          wins: { increment: homeWon ? 1 : 0 },
          losses: { increment: homeWon ? 0 : 1 },
          pointsFor: { increment: homeScore },
          pointsAgainst: { increment: awayScore },
        },
      }),
      prisma.team.update({
        where: { id: existing.awayTeamId },
        data: {
          wins: { increment: homeWon ? 0 : 1 },
          losses: { increment: homeWon ? 1 : 0 },
          pointsFor: { increment: awayScore },
          pointsAgainst: { increment: homeScore },
        },
      }),
    ]);
  }

  return NextResponse.json(serializeGame(game));
}
