import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_COOKIE, verifyAdminToken } from "@/lib/session-token";

/**
 * First line of protection for every admin route. Each admin page and API
 * handler checks again on the server (and re-reads the admin from the database).
 */
export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const isApi = pathname.startsWith("/api/admin");
  if (pathname === "/admin/login" || pathname === "/api/admin/login") return NextResponse.next();

  const claims = await verifyAdminToken(req.cookies.get(ADMIN_COOKIE)?.value);
  if (!claims) {
    if (isApi) return NextResponse.json({ error: "Please sign in" }, { status: 401 });
    const url = req.nextUrl.clone();
    url.pathname = "/admin/login";
    url.search = "";
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*"],
};
