import { hash } from "bcryptjs";
import { Prisma } from "@prisma/client";
import { after, NextResponse } from "next/server";
import { googleSignInEnabled } from "@/lib/auth";
import { db } from "@/lib/db";
import { mailConfigured, processDeliveries } from "@/lib/deliveries";
import { rateLimit } from "@/lib/rate-limit";
import { appUrl, encrypt, readJson, requestIp, requireSameOrigin, RequestError } from "@/lib/security";
import { googleRegistrationCookie, googleRegistrationLifetime, googleRegistrationSchema, registrationSchema } from "@/lib/registration";
import { registerAccount } from "@/lib/register-account";
import { legalProfile } from "@/lib/legal-contact";

export async function POST(request: Request) {
  const ip = requestIp(request.headers);
  try {
    requireSameOrigin(request);
    if (process.env.NODE_ENV === "production" && !legalProfile()) throw new RequestError("New registrations are temporarily unavailable. Please try again later.", 503);
    await rateLimit("register-ip", ip, 10, 3600);
    const body = await readJson(request, 8192);
    if (process.env.NODE_ENV === "production" && !mailConfigured()) throw new RequestError("Account email delivery is not configured.", 503);

    const google = googleRegistrationSchema.safeParse(body);
    if (google.success) {
      if (!googleSignInEnabled) throw new RequestError("Google signup is currently unavailable.", 503);
      const response = NextResponse.json({ ok: true });
      response.cookies.set(googleRegistrationCookie, encrypt(JSON.stringify({
        registration: google.data,
        expiresAt: Date.now() + googleRegistrationLifetime * 1000,
      })), {
        httpOnly: true,
        secure: appUrl().startsWith("https:"),
        sameSite: "lax",
        path: "/api/auth",
        maxAge: googleRegistrationLifetime,
      });
      return response;
    }

    const parsed = registrationSchema.safeParse(body);
    if (!parsed.success) throw new RequestError("Check your details, accept the required choices, and try again. Reload if the notice has changed.", 400);
    if (await db.user.findUnique({ where: { email: parsed.data.email }, select: { id: true } })) {
      throw new RequestError("An account with this email already exists.", 409);
    }
    try {
      const { name, email, organization, legalVersion } = parsed.data;
      await registerAccount({ kind: "password", name, email, organization, legalVersion, passwordHash: await hash(parsed.data.password, 12) }, {
        ip, userAgent: request.headers.get("user-agent"),
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        const existingOrganization = await db.$queryRaw<{ id: string }[]>`SELECT id FROM "Organization" WHERE lower(btrim(name)) = lower(${parsed.data.organization}) LIMIT 1`;
        throw new RequestError(existingOrganization.length ? "An organization with that name already exists." : "An account with this email already exists.", 409);
      }
      throw error;
    }
    if (mailConfigured()) after(async () => { await processDeliveries(); });
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (error) {
    if (error instanceof RequestError) return NextResponse.json({ error: error.message }, { status: error.status });
    throw error;
  }
}
