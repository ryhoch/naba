import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const UpdatePlayerSchema = z.object({
  name: z.string().min(1).optional(),
  teamId: z.string().optional(),
  position: z.string().nullable().optional(),
  jerseyNumber: z.number().int().min(0).nullable().optional(),
  headshotUrl: z.string().nullable().optional(),
  isActive: z.boolean().optional(),
});

export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const body = await req.json();
  const parsed = UpdatePlayerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const data: Record<string, unknown> = {};
  if (parsed.data.name !== undefined) data.name = parsed.data.name;
  if (parsed.data.teamId !== undefined) data.teamId = parsed.data.teamId;
  if (parsed.data.position !== undefined) data.position = parsed.data.position;
  if (parsed.data.jerseyNumber !== undefined)
    data.jerseyNumber = parsed.data.jerseyNumber;
  if (parsed.data.headshotUrl !== undefined)
    data.headshotUrl = parsed.data.headshotUrl;
  if (parsed.data.isActive !== undefined) data.isActive = parsed.data.isActive;

  const player = await prisma.player.update({ where: { id: params.id }, data });
  return NextResponse.json(player);
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  await prisma.playerGameStat.deleteMany({ where: { playerId: params.id } });
  await prisma.player.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
