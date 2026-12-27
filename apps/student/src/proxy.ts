import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

function hasAuthCookie(request: NextRequest): boolean {
  return request.cookies
    .getAll()
    .some((c) => c.name.startsWith("sb-") && c.name.includes("-auth-token"));
}

function getPublicOrigin(request: NextRequest): string {
  const host =
    request.headers.get("x-forwarded-host") ??
    process.env.APP_HOST ??
    request.headers.get("host");
  if (!host) {
    return request.nextUrl.origin;
  }
  const proto =
    request.headers.get("x-forwarded-proto") ??
    (host.startsWith("localhost") || host.startsWith("127.0.0.1")
      ? "http"
      : "https");
  return `${proto}://${host}`;
}

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const origin = getPublicOrigin(request);

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    return response;
  }

  if (!hasAuthCookie(request)) {
    return NextResponse.redirect(new URL("/login", origin));
  }

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(
        cookiesToSet: { name: string; value: string; options?: CookieOptions }[]
      ) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      }
    }
  });

  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;

  if (!userId) {
    return NextResponse.redirect(new URL("/login", origin));
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, status")
    .eq("id", userId)
    .maybeSingle<{ role: string; status: string }>();

  const isStatusPage = request.nextUrl.pathname === "/student/status";

  if (!profile || profile.status !== "approved") {
    if (isStatusPage) {
      return response;
    }
    return NextResponse.redirect(new URL("/student/status", origin));
  }

  if (profile.role !== "student") {
    return NextResponse.redirect(new URL("/warden", origin));
  }

  if (isStatusPage) {
    return NextResponse.redirect(new URL("/student", origin));
  }

  return response;
}

export const config = {
  matcher: ["/student", "/student/:path*"]
};
