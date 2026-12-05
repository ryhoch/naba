import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const UpdateStatSchema = z.object({
  points: z.number().int().min(0),
  rebounds: z.number().int().min(0),
  assists: z.number().int().min(0),
  blocks: z.number().int().min(0),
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

export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const body = await req.json();
  const parsed = UpdateStatSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const stat = await prisma.playerGameStat.update({
    where: { id: params.id },
    data: parsed.data,
  });

  return NextResponse.json(stat);
}
