import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/session-token";

const PUBLIC_AUTH_PATHS = new Set([
  "/login",
  "/admin/login",
  "/super-admin/login",
  "/register",
  "/akses-ditolak",
]);

function isPesertaProtectedPath(pathname: string): boolean {
  return (
    pathname === "/" ||
    pathname.startsWith("/gabung-kelas") ||
    pathname.startsWith("/riwayat-nilai") ||
    pathname.startsWith("/profil") ||
    pathname.startsWith("/ujian")
  );
}

function redirectTo(request: NextRequest, targetPath: string): NextResponse {
  const url = request.nextUrl.clone();
  const [pathname, search] = targetPath.split("?");
  url.pathname = pathname;
  url.search = search ? `?${search}` : "";
  return NextResponse.redirect(url);
}

function redirectAccessDenied(
  request: NextRequest,
  fromPath: string,
  requiredRole: "super_admin" | "admin" | "peserta"
): NextResponse {
  return redirectTo(
    request,
    `/akses-ditolak?from=${encodeURIComponent(fromPath)}&required=${requiredRole}`
  );
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api") ||
    pathname.startsWith("/icons") ||
    pathname === "/favicon.ico" ||
    PUBLIC_AUTH_PATHS.has(pathname)
  ) {
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = await verifySessionToken(token);

  if (pathname === "/super-admin" || pathname.startsWith("/super-admin/")) {
    if (!session) {
      return redirectTo(request, "/super-admin/login");
    }
    if (session.role !== "super_admin") {
      return redirectAccessDenied(request, pathname, "super_admin");
    }
    return NextResponse.next();
  }

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    if (!session) {
      return redirectTo(request, "/admin/login");
    }
    if (session.role !== "admin" && session.role !== "super_admin") {
      return redirectAccessDenied(request, pathname, "admin");
    }
    return NextResponse.next();
  }

  if (isPesertaProtectedPath(pathname)) {
    if (!session) {
      return redirectTo(request, "/login");
    }
    if (pathname === "/") {
      if (session.role === "super_admin") {
        return redirectTo(request, "/super-admin");
      }
      if (session.role === "admin") {
        return redirectTo(request, "/admin");
      }
      return NextResponse.next();
    }
    if (session.role !== "peserta") {
      return redirectAccessDenied(request, pathname, "peserta");
    }
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
