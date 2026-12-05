import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const StatEntrySchema = z.object({
  playerId: z.string(),
  points: z.number().int().min(0).default(0),
  rebounds: z.number().int().min(0).default(0),
  assists: z.number().int().min(0).default(0),
  blocks: z.number().int().min(0).default(0),
  offRebounds: z.number().int().min(0).default(0),
  defRebounds: z.number().int().min(0).default(0),
  fgMade: z.number().int().min(0).default(0),
  fgAttempted: z.number().int().min(0).default(0),
  twoPointMade: z.number().int().min(0).default(0),
  twoPointAttempted: z.number().int().min(0).default(0),
  steals: z.number().int().min(0).default(0),
  dunks: z.number().int().min(0).default(0),
  airballs: z.number().int().min(0).default(0),
});

const StatsSchema = z.object({
  gameId: z.string(),
  stats: z.array(StatEntrySchema),
});

export async function POST(req: NextRequest) {
  const body = await req.json();
  const parsed = StatsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { gameId, stats } = parsed.data;

  const game = await prisma.game.findUnique({ where: { id: gameId } });
  if (!game) {
    return NextResponse.json({ error: "Game not found" }, { status: 404 });
  }

  const upserted = await Promise.all(
    stats.map(({ playerId, ...data }) =>
      prisma.playerGameStat.upsert({
        where: { playerId_gameId: { playerId, gameId } },
        create: { playerId, gameId, ...data },
        update: { ...data },
      })
    )
  );

  return NextResponse.json({ success: true, count: upserted.length });
}

export async function GET() {
  const [totalGames, totalStatEntries] = await Promise.all([
    prisma.game.count({ where: { status: "FINAL" } }),
    prisma.playerGameStat.count(),
  ]);

  return NextResponse.json({ totalGames, totalStatEntries });
}
