import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { getIronSession } from "iron-session"
import { adminSessionOptions, type AdminSession } from "@/lib/adminSession"

const OPEN_API = new Set(["/api/admin/login"])

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  if (pathname.startsWith("/api/")) {
    if (OPEN_API.has(pathname)) {
      return NextResponse.next()
    }
    const isAdminPath = pathname.startsWith("/api/admin/")
    const isWrite = !["GET", "HEAD", "OPTIONS"].includes(request.method)
    if (isAdminPath || isWrite) {
      const response = NextResponse.next()
      try {
        const session = await getIronSession<AdminSession>(request, response, adminSessionOptions)
        if (session.isAdmin) return response
      } catch {}
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: ["/api/:path*"],
}
