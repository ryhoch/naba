import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { toYouTubeEmbed } from "@/lib/youtube";

export const dynamic = "force-dynamic";

const CreateVideoSchema = z.object({
  type: z.enum(["featured", "highlight"]),
  title: z.string().min(1),
  url: z.string().min(1),
  sortOrder: z.number().int().default(0),
});

export async function GET() {
  const videos = await prisma.videoConfig.findMany({
    orderBy: [{ type: "asc" }, { sortOrder: "asc" }],
  });
  return NextResponse.json(
    videos.map((v) => ({
      ...v,
      createdAt: v.createdAt.toISOString(),
    }))
  );
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const parsed = CreateVideoSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const video = await prisma.videoConfig.create({
    data: {
      type: parsed.data.type,
      title: parsed.data.title,
      url: toYouTubeEmbed(parsed.data.url),
      sortOrder: parsed.data.sortOrder,
    },
  });

  return NextResponse.json(
    { ...video, createdAt: video.createdAt.toISOString() },
    { status: 201 }
  );
}
