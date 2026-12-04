import { compare } from "bcryptjs";
import { getServerSession, type NextAuthOptions } from "next-auth";
import { cookies, headers } from "next/headers";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import { z } from "zod";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { appUrl, requestIp, secret, validPassword } from "@/lib/security";
import { authorizeGoogleUser, findGoogleUser, registerGoogleUser } from "@/lib/google-sign-in";
import { googleRegistrationForCallback, googleStateCookie } from "@/lib/google-registration";
import { googleRegistrationCookie } from "@/lib/registration";

const credentialsSchema = z.object({
  email: z.string().trim().email().transform((value) => value.toLowerCase()),
  password: z.string().min(8).max(128),
});

const googleClientId = process.env.GOOGLE_CLIENT_ID?.trim();
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();

export const authOptions: NextAuthOptions = {
  secret: secret(),
  logger: {
    // OAuth error details can contain authorization codes and provider responses.
    error(code) {
      console.error("[next-auth]", code);
    },
  },
  session: { strategy: "jwt", maxAge: 60 * 60 * 24 * 30 },
  pages: { signIn: "/sign-in" },
  providers: [
    CredentialsProvider({
      name: "Email and password",
      credentials: { email: { label: "Email", type: "email" }, password: { label: "Password", type: "password" } },
      async authorize(credentials, request) {
        const parsed = credentialsSchema.safeParse(credentials);
        if (!parsed.success) return null;
        if (!validPassword(parsed.data.password)) return null;
        await rateLimit("login-ip", requestIp(request.headers ?? {}), 30, 900);
        await rateLimit("login-email", parsed.data.email, 10, 900);
        const user = await db.user.findUnique({ where: { email: parsed.data.email } });
        const correct = await compare(parsed.data.password, user?.passwordHash ?? "$2b$12$4c6BgWXuJTTvJMbP36gI/euayBUe62svIqnlvl98pU1eOod6nwImi");
        if (!user?.passwordHash || !correct) return null;
        return { id: user.id, email: user.email, name: user.name, sessionVersion: user.sessionVersion };
      },
    }),
    ...(googleClientId && googleClientSecret ? [
      GoogleProvider({
        clientId: googleClientId,
        clientSecret: googleClientSecret,
        authorization: { params: { scope: "openid email" } },
      }),
    ] : []),
  ],
  callbacks: {
    async signIn({ account, profile }) {
      if (account?.provider !== "google") return true;

      let failurePath = "/sign-in?error=GoogleConnectionRequired";
      try {
        const session = await getServerSession(authOptions);
        if (session?.user.id) failurePath = "/settings?google=connection-failed";
        if (await authorizeGoogleUser(account.providerAccountId, profile, session?.user)) return true;
        if (!session?.user.id) {
          const jar = await cookies();
          const registration = googleRegistrationForCallback(jar.get(googleRegistrationCookie)?.value, jar.get(googleStateCookie())?.value);
          if (registration) {
            failurePath = "/sign-up?method=google&error=google-failed";
            const requestHeaders = await headers();
            const result = await registerGoogleUser(account.providerAccountId, profile, registration, {
              ip: requestIp(requestHeaders), userAgent: requestHeaders.get("user-agent"),
            });
            if (result === "registered") return true;
            failurePath = `/sign-up?method=google&error=${result}`;
          }
        }
      } catch {
        console.error("[next-auth] Google account connection failed");
      }
      return new URL(failurePath, appUrl()).href;
    },
    async jwt({ token, user, account }) {
      if (account?.provider === "google") {
        const localUser = await findGoogleUser(account.providerAccountId);
        if (!localUser) throw new Error("Google account unavailable");
        return { ...localUser, sub: localUser.id };
      }
      if (user) { token.id = user.id; token.sessionVersion = user.sessionVersion; }
      return token;
    },
    session({ session, token }) {
      if (session.user) { session.user.id = token.id; session.user.sessionVersion = token.sessionVersion ?? 0; }
      return session;
    },
  },
};

export const googleSignInEnabled = authOptions.providers.some(provider => provider.id === "google");
