import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth";

/**
 * Next 16 renamed `middleware` → `proxy`. This gate protects the dashboard and
 * its data APIs behind a signed session cookie. The matcher already excludes the
 * login page, the auth endpoints, and public/static assets, so everything that
 * reaches here must be authenticated.
 */
export async function proxy(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (await verifySessionToken(token)) {
    return NextResponse.next();
  }

  // Unauthenticated. APIs get a clean 401; pages bounce to the login screen.
  const { pathname } = request.nextUrl;
  if (pathname.startsWith("/api")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const loginUrl = new URL("/login", request.url);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: [
    /*
     * Protect everything except:
     * - api/auth   (login + logout endpoints)
     * - login      (the login page itself)
     * - PWA / metadata assets: manifest, icon, apple-icon, favicon
     * - _next internals and image optimizer
     */
    "/((?!api/auth|login|manifest.webmanifest|icon|apple-icon|favicon.ico|_next/static|_next/image).*)",
  ],
};
