import { NextResponse, type NextRequest } from "next/server";

/**
 * Stamps the real pathname onto every buyer-dashboard request so the user
 * layout can grant pending sellers access to the wishlist page only (see
 * src/app/dashboard/user/layout.tsx). The matcher covers the whole segment
 * and `set` overwrites any client-supplied value, so the header the layout
 * trusts cannot be forged.
 */
export function proxy(request: NextRequest) {
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-pathname", request.nextUrl.pathname);
  return NextResponse.next({ request: { headers: requestHeaders } });
}

export const config = {
  matcher: ["/dashboard/user/:path*"],
};
