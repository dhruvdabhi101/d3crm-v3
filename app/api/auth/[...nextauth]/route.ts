import NextAuth from "next-auth";
import { authOptions } from "@/lib/auth";
import { NextRequest, NextResponse } from "next/server";
import { appUrl, encrypt, readText, RequestError } from "@/lib/security";
import { googleRegistrationCookie, googleRegistrationLifetime } from "@/lib/registration";
import { googleStateCookie, readGoogleRegistration } from "@/lib/google-registration";

const handler = NextAuth(authOptions);

export { handler as GET };

export async function POST(request: NextRequest, context: { params: Promise<{ nextauth: string[] }> }) {
  try {
    const body = await readText(request, 8192);
    const url = new URL(request.url);
    const signup = url.pathname.endsWith("/signin/google") && url.searchParams.get("flow") === "signup";
    if (signup) url.searchParams.delete("flow");
    const intent = signup ? readGoogleRegistration(request.cookies.get(googleRegistrationCookie)?.value) : null;
    if (signup && !intent) return NextResponse.json({ url: new URL("/sign-up?method=google&error=google-expired", appUrl()).href });

    const response: Response = await handler(new NextRequest(url, { method: "POST", headers: request.headers, body }), context);
    if (!intent) return response;
    const stateName = googleStateCookie() + "=";
    const state = response.headers.getSetCookie().find(cookie => cookie.startsWith(stateName))?.split(";")[0]?.slice(stateName.length);
    if (!state) return response;
    const bound = new NextResponse(response.body, { status: response.status, headers: response.headers });
    bound.cookies.set(googleRegistrationCookie, encrypt(JSON.stringify({ ...intent, stateCookie: decodeURIComponent(state) })), {
      httpOnly: true, sameSite: "lax", secure: appUrl().startsWith("https:"),
      path: "/api/auth", maxAge: googleRegistrationLifetime,
    });
    return bound;
  } catch (error) {
    if (error instanceof RequestError) return NextResponse.json({ error: error.message }, { status: error.status });
    throw error;
  }
}
