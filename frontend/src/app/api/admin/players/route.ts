import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const CreatePlayerSchema = z.object({
  name: z.string().min(1),
  teamId: z.string().min(1),
  position: z.string().optional(),
  jerseyNumber: z.number().int().min(0).optional(),
  headshotUrl: z.string().optional(),
  isSubstitute: z.boolean().optional(),
});

export async function GET() {
  const players = await prisma.player.findMany({
    include: { team: { select: { id: true, name: true, abbreviation: true } } },
    orderBy: [{ team: { name: "asc" } }, { name: "asc" }],
  });
  return NextResponse.json(
    players.map((p) => ({
      id: p.id,
      name: p.name,
      teamId: p.teamId,
      position: p.position,
      jerseyNumber: p.jerseyNumber,
      headshotUrl: p.headshotUrl,
      isActive: p.isActive,
      isSubstitute: p.isSubstitute,
      team: p.team,
    }))
  );
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const parsed = CreatePlayerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const team = await prisma.team.findUnique({ where: { id: parsed.data.teamId } });
  if (!team) {
    return NextResponse.json({ error: "Team not found" }, { status: 404 });
  }

  const player = await prisma.player.create({
    data: {
      name: parsed.data.name,
      teamId: parsed.data.teamId,
      position: parsed.data.position ?? null,
      jerseyNumber: parsed.data.jerseyNumber ?? null,
      headshotUrl: parsed.data.headshotUrl ?? null,
      isSubstitute: parsed.data.isSubstitute ?? false,
    },
    include: { team: { select: { id: true, name: true, abbreviation: true } } },
  });

  return NextResponse.json(player, { status: 201 });
}
