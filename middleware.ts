import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isUpmEmail } from "@/lib/constants";

const PROTECTED_ROUTES = ["/my-listings", "/listings/new", "/profile"];

/**
 * Refreshes the Supabase auth session on every request and gates
 * protected routes to signed-in users.
 */
export async function middleware(request: NextRequest) {
  // Dev preview pages must render without Supabase env vars / sign-in
  if (request.nextUrl.pathname.startsWith("/dev")) {
    return NextResponse.next();
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(
          cookiesToSet: {
            name: string;
            value: string;
            options?: Record<string, unknown>;
          }[],
        ) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  // No Supabase session cookies → visitor can't be signed in. Skip the
  // getUser() network call entirely for logged-out traffic (home, login, etc.).
  const hasSessionCookie = request.cookies
    .getAll()
    .some((c) => c.name.startsWith("sb-") && c.name.endsWith("-auth-token"));

  let user: Awaited<ReturnType<typeof supabase.auth.getUser>>["data"]["user"] =
    null;

  if (hasSessionCookie) {
    const result = await supabase.auth.getUser();
    user = result.data.user;
  }

  const isProtected = PROTECTED_ROUTES.some((route) =>
    request.nextUrl.pathname.startsWith(route),
  );

  const isSignupPath = request.nextUrl.pathname.startsWith("/signup");

  // Never redirect API routes — they handle their own auth and return JSON.
  // Redirecting a fetch() POST would silently turn the JSON response into
  // an HTML page (this broke the signup form: it looked stuck on "Saving…").
  const isApiRoute = request.nextUrl.pathname.startsWith("/api");

  if (isProtected && !user && !isApiRoute) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(url);
  }

  // UPM-only gate (defense in depth): the login form and auth callback both
  // enforce @upm.edu.my, but any session created another way can't use
  // protected routes either.
  if (user) {
    if (!isUpmEmail(user.email ?? "")) {
      const url = request.nextUrl.clone();
      url.pathname = "/login";
      url.searchParams.set("error", "invalid_domain");
      return NextResponse.redirect(url);
    }
  }

  // New users must finish signup before using the app.
  // Once profile_completed is true it never flips back, so cache the verdict
  // in a cookie and skip the profiles query on subsequent requests.
  if (user && !isSignupPath && !isApiRoute) {
    const completedCookie = request.cookies.get("sb-profile-completed");

    if (completedCookie?.value !== user.id) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("profile_completed")
        .eq("id", user.id)
        .single();

      if (profile?.profile_completed) {
        // Keyed to the user id so a cookie left over from a previous
        // account on the same browser can't skip someone else's check.
        request.cookies.set("sb-profile-completed", user.id);
        response.cookies.set("sb-profile-completed", user.id, {
          httpOnly: true,
          sameSite: "lax",
          maxAge: 60 * 60 * 24 * 30,
        });
      } else {
        const url = request.nextUrl.clone();
        url.pathname = "/signup/complete";
        return NextResponse.redirect(url);
      }
    }
  }

  // Signed-in users with a completed profile skip the landing page — the
  // marketing copy is for first-time visitors only. Incomplete profiles must
  // NOT be bounced (they'd bypass the /signup/complete gate above).
  if (
    request.nextUrl.pathname === "/" &&
    user &&
    request.cookies.get("sb-profile-completed")?.value === user.id
  ) {
    const url = request.nextUrl.clone();
    url.pathname = "/browse";
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  matcher: [
    // Run on everything except static assets and Next internals
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
