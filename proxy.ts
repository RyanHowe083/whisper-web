import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const PROTECTED_PREFIXES = ["/creator", "/host", "/admin", "/inbox", "/home"];
const isStaging = process.env.DEPLOYMENT_ENV === "staging" || process.env.NEXT_PUBLIC_DEPLOYMENT_ENV === "staging";

function stagingPerimeter(request: NextRequest) {
  if (!isStaging) return null;
  const username = process.env.STAGING_BASIC_AUTH_USER;
  const password = process.env.STAGING_BASIC_AUTH_PASSWORD;
  if (!username || !password) return new NextResponse("Staging perimeter is not configured", {
    status: 503,
    headers: { "X-Robots-Tag": "noindex, nofollow" },
  });
  const authorization = request.headers.get("authorization");
  if (authorization?.startsWith("Basic ")) {
    try {
      if (atob(authorization.slice(6)) === `${username}:${password}`) return null;
    } catch {
      return unauthorized();
    }
  }
  return unauthorized();
}

function unauthorized() {
  return new NextResponse("Staging access required", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="Whisper staging"', "X-Robots-Tag": "noindex, nofollow" },
  });
}

export function proxy(request: NextRequest) {
  const perimeterResponse = stagingPerimeter(request);
  if (perimeterResponse) return perimeterResponse;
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

  const response = NextResponse.next();
  if (isStaging) response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};
