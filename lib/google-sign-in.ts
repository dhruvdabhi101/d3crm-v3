import { ConsentAction, ConsentPurpose, Prisma } from "@prisma/client";
import { z } from "zod";
import { db } from "./db.ts";
import { rateLimit } from "./rate-limit.ts";
import { googleSignInNoticeVersion } from "./legal.ts";
import { googleRegistrationSchema } from "./registration.ts";
import { registerAccount } from "./register-account.ts";

type GoogleSessionUser = { id: string; sessionVersion: number };

const googleClaims = z.object({
  sub: z.string().min(1).max(255),
  email: z.string().trim().email().max(254).toLowerCase(),
  email_verified: z.literal(true),
  hd: z.string().min(1).optional(),
});

export async function registerGoogleUser(
  subject: string,
  rawClaims: unknown,
  registration: z.infer<typeof googleRegistrationSchema>,
  request: { ip: string; userAgent: string | null },
) {
  const claims = googleClaims.safeParse(rawClaims);
  // Only Google-hosted addresses are safe to use for immediate password recovery.
  if (!claims.success || claims.data.sub !== subject || (!claims.data.email.endsWith("@gmail.com") && !claims.data.hd)) {
    return "google-email";
  }
  try {
    await registerAccount({ ...registration, kind: "google", subject, email: claims.data.email }, request);
    return "registered";
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return "google-conflict";
    throw error;
  }
}

const eligibleUser = {
  emailVerifiedAt: { not: null },
  accountConsentAt: { not: null },
  memberships: { some: {} },
} satisfies Prisma.UserWhereInput;

export async function grantGoogleConsent(user: GoogleSessionUser) {
  return db.$transaction(async tx => {
    const where = { ...eligibleUser, id: user.id, sessionVersion: user.sessionVersion };
    const { count } = await tx.user.updateMany({
      where: { ...where, googleConsentAt: null },
      data: { googleConsentAt: new Date() },
    });
    if (count === 0) {
      return Boolean(await tx.user.findFirst({
        where: { ...where, googleConsentAt: { not: null } },
        select: { id: true },
      }));
    }
    await tx.consentRecord.create({
      data: {
        userId: user.id, purpose: ConsentPurpose.GOOGLE_SIGN_IN, action: ConsentAction.GRANT,
        noticeVersion: googleSignInNoticeVersion, channel: "settings",
      },
    });
    return true;
  });
}

export async function withdrawGoogleConsent(tx: Prisma.TransactionClient, userId: string) {
  const { count } = await tx.user.updateMany({
    where: { id: userId, googleConsentAt: { not: null } },
    data: { googleConsentAt: null, googleSubject: null },
  });
  if (count === 0) return;
  await tx.consentRecord.create({
    data: {
      userId, purpose: ConsentPurpose.GOOGLE_SIGN_IN, action: ConsentAction.WITHDRAW,
      noticeVersion: googleSignInNoticeVersion, channel: "settings",
    },
  });
}

export function findGoogleUser(subject: string) {
  return db.user.findUnique({
    where: { googleSubject: subject, googleConsentAt: { not: null }, ...eligibleUser },
    select: { id: true, email: true, name: true, sessionVersion: true },
  });
}

export async function authorizeGoogleUser(
  subject: string,
  rawClaims: unknown,
  sessionUser?: GoogleSessionUser,
) {
  const claims = googleClaims.safeParse(rawClaims);
  if (!claims.success || claims.data.sub !== subject) return false;

  const connected = await findGoogleUser(subject);
  if (connected) return !sessionUser || connected.id === sessionUser.id;
  if (!sessionUser) return false;

  await rateLimit("google-connect", sessionUser.id, 10, 900);
  try {
    const { count } = await db.user.updateMany({
      where: {
        ...eligibleUser,
        id: sessionUser.id,
        sessionVersion: sessionUser.sessionVersion,
        email: claims.data.email,
        googleSubject: null,
        googleConsentAt: { not: null },
      },
      data: { googleSubject: subject },
    });
    if (count === 1) return true;
    return (await findGoogleUser(subject))?.id === sessionUser.id;
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return false;
    throw error;
  }
}
