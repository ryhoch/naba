import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const UpdateTeamSchema = z.object({
  name: z.string().min(1).optional(),
  abbreviation: z.string().min(1).max(5).optional(),
  logoUrl: z.string().nullable().optional(),
  division: z.string().optional(),
});

export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const body = await req.json();
  const parsed = UpdateTeamSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const data: Record<string, unknown> = {};
  if (parsed.data.name !== undefined) data.name = parsed.data.name;
  if (parsed.data.abbreviation !== undefined)
    data.abbreviation = parsed.data.abbreviation.toUpperCase();
  if (parsed.data.logoUrl !== undefined) data.logoUrl = parsed.data.logoUrl;
  if (parsed.data.division !== undefined) data.division = parsed.data.division;

  const team = await prisma.team.update({ where: { id: params.id }, data });
  return NextResponse.json(team);
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const count = await prisma.player.count({ where: { teamId: params.id } });
  if (count > 0) {
    return NextResponse.json(
      { error: "Cannot delete team with players. Remove all players first." },
      { status: 400 }
    );
  }
  await prisma.team.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
