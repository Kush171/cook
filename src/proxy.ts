import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { verifySessionToken, SESSION_COOKIE } from "@/lib/auth";

// Проверка сессии до рендера страниц. Proxy — работает на Node.js runtime по
// умолчанию. Полная верификация токена — по HMAC (verifySessionToken).
const PUBLIC_PATHS = new Set(["/login", "/register", "/forgot-password", "/principles"]);

export const config = {
  matcher: ["/((?!_next/static|_next/image|_next/data|favicon.ico|robots.txt|sitemap.xml|principles).*)"],
};

export function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  // публичные auth API — разрешено (register/verify/reset — без сессии)
  if (path.startsWith("/api/auth")) return NextResponse.next();
  // публичные маршруты — разрешено
  if (PUBLIC_PATHS.has(path)) return NextResponse.next();
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const session = token ? verifySessionToken(decodeURIComponent(token)) : null;
  if (session) return NextResponse.next();
  const url = new URL("/login", request.url);
  url.searchParams.set("next", path);
  return NextResponse.redirect(url);
}
