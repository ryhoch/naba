import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const CreateTeamSchema = z.object({
  name: z.string().min(1),
  abbreviation: z.string().min(1).max(5),
  logoUrl: z.string().optional(),
  division: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const body = await req.json();
  const parsed = CreateTeamSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const team = await prisma.team.create({
    data: {
      name: parsed.data.name,
      abbreviation: parsed.data.abbreviation.toUpperCase(),
      logoUrl: parsed.data.logoUrl ?? null,
      division: parsed.data.division ?? "A",
    },
  });

  return NextResponse.json(team, { status: 201 });
}
