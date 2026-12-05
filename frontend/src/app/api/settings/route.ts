import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

// GET /api/settings?key=XXXX — returns { key, value } or 404
export async function GET(req: NextRequest) {
  const key = req.nextUrl.searchParams.get("key");
  if (!key) {
    return NextResponse.json({ error: "key param required" }, { status: 400 });
  }
  const setting = await prisma.siteSetting.findUnique({ where: { key } });
  if (!setting) return NextResponse.json({ value: null });
  return NextResponse.json(setting);
}

// POST /api/settings — upsert { key, value }
export async function POST(req: NextRequest) {
  const { key, value } = await req.json();
  if (!key || value === undefined) {
    return NextResponse.json({ error: "key and value required" }, { status: 400 });
  }
  const setting = await prisma.siteSetting.upsert({
    where: { key },
    update: { value: String(value) },
    create: { key, value: String(value) },
  });
  return NextResponse.json(setting);
}
