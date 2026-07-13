import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const PROTECTED_PREFIXES = ["/creator", "/host", "/admin", "/inbox", "/home"];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasSession = Boolean(request.cookies.get("whisper_session")?.value);
  const hasDevIdentity = process.env.NODE_ENV === "development"
    && request.cookies.get("whisper_dev_identity")?.value === "1";
  const isProtected = PROTECTED_PREFIXES.some((prefix) => pathname.startsWith(prefix));

  if (isProtected && !hasSession && !hasDevIdentity) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/creator/:path*",
    "/host/:path*",
    "/admin/:path*",
    "/inbox",
    "/home",
  ],
};
