import { NextResponse, type NextRequest } from "next/server";

/**
 * Passes the requested path to server layouts (as x-pp-path) so a signed-out visitor can be
 * sent to /login?next=<path> and brought back after signing in.
 */
export function middleware(req: NextRequest) {
  const headers = new Headers(req.headers);
  headers.set("x-pp-path", req.nextUrl.pathname + req.nextUrl.search);
  return NextResponse.next({ request: { headers } });
}

export const config = {
  matcher: ["/((?!api/|_next/|tenants/|favicon|.*\\.(?:png|svg|ico|jpg|webp|woff2?)$).*)"],
};
