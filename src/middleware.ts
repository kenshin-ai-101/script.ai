import { type NextRequest, NextResponse } from "next/server";
import { isLocale } from "@/i18n/config";
import {
  LOCALE_COOKIE,
  resolveRequestLocale,
} from "@/i18n/resolve-request-locale";
import { updateSession } from "@/lib/supabase/middleware";

const ONE_YEAR = 60 * 60 * 24 * 365;
const CURRENT_PATH_HEADER = "x-laper-current-path";

function shouldBypassLocaleRouting(pathname: string) {
  return (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api") ||
    pathname.startsWith("/auth") ||
    pathname === "/login" ||
    pathname === "/register" ||
    pathname.includes(".")
  );
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set(
    CURRENT_PATH_HEADER,
    `${pathname}${request.nextUrl.search}`,
  );

  if (shouldBypassLocaleRouting(pathname)) {
    return updateSession(
      request,
      NextResponse.next({ request: { headers: requestHeaders } }),
    );
  }

  const firstSegment = pathname.split("/")[1];

  if (isLocale(firstSegment)) {
    const url = request.nextUrl.clone();
    const stripped =
      pathname.slice(`/${firstSegment}`.length) || "/";
    url.pathname = stripped === "" ? "/" : stripped;

    const response = NextResponse.redirect(url);
    response.cookies.set(LOCALE_COOKIE, firstSegment, {
      path: "/",
      maxAge: ONE_YEAR,
    });
    return updateSession(request, response);
  }

  const locale = resolveRequestLocale(request);
  const url = request.nextUrl.clone();
  url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;

  const response = NextResponse.rewrite(url, {
    request: { headers: requestHeaders },
  });
  response.cookies.set(LOCALE_COOKIE, locale, {
    path: "/",
    maxAge: ONE_YEAR,
  });
  return updateSession(request, response);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
