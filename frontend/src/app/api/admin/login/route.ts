import { NextResponse } from "next/server"
import { cookies } from "next/headers"
import { getIronSession } from "iron-session"
import { createHash, timingSafeEqual } from "crypto"
import { adminSessionOptions, type AdminSession } from "@/lib/adminSession"

export const dynamic = "force-dynamic"

function safeEqual(a: string, b: string) {
  const ha = createHash("sha256").update(a).digest()
  const hb = createHash("sha256").update(b).digest()
  return timingSafeEqual(ha, hb)
}

export async function POST(request: Request) {
  const expected = process.env.ADMIN_PASSWORD
  if (!expected || !process.env.SESSION_SECRET) {
    return NextResponse.json({ error: "Server not configured" }, { status: 500 })
  }

  let password = ""
  try {
    const body = await request.json()
    if (typeof body?.password === "string") password = body.password
  } catch {}

  if (!safeEqual(password, expected)) {
    await new Promise((r) => setTimeout(r, 500))
    return NextResponse.json({ error: "Invalid password" }, { status: 401 })
  }

  const session = await getIronSession<AdminSession>(cookies(), adminSessionOptions)
  session.isAdmin = true
  await session.save()
  return NextResponse.json({ ok: true })
}
