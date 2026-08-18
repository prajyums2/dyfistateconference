import { auth } from "@/lib/auth/auth"
import { NextResponse } from "next/server"

export async function proxy(req: Request) {
  const session = await auth()

  const pathname = new URL(req.url).pathname

  // Protect admin routes
  if (pathname.startsWith("/admin")) {
    if (!session) {
      return NextResponse.redirect(new URL("/login", req.url))
    }
    const role = session.user.role
    if (role === "admin" || role === "super_admin") {
      return NextResponse.next()
    }
    // Shared committee login: allow only into their own committee dashboard.
    if (
      role === "committee" &&
      session.user.committeeConference &&
      session.user.committeeType &&
      pathname ===
        `/admin/conferences/${session.user.committeeConference}/committee/${session.user.committeeType}`
    ) {
      return NextResponse.next()
    }
    return NextResponse.redirect(new URL("/dashboard", req.url))
  }

  // Protect delegate routes
  if (pathname.startsWith("/dashboard")) {
    if (!session) {
      return NextResponse.redirect(new URL("/login", req.url))
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: ["/admin/:path*", "/dashboard/:path*"],
}
