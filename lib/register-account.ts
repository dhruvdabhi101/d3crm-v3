import { ConsentAction, ConsentPurpose, Role } from "@prisma/client";
import type { z } from "zod";
import { db } from "./db.ts";
import { hashIp } from "./keys.ts";
import { mailConfigured } from "./deliveries.ts";
import { queueAccountToken } from "./account.ts";
import { toSlug } from "./slug.ts";
import type { googleRegistrationSchema, registrationSchema } from "./registration.ts";

type Registration = Pick<z.infer<typeof registrationSchema>, "name" | "organization" | "email" | "legalVersion"> & (
  | { kind: "password"; passwordHash: string }
  | { kind: "google"; subject: string; googleNoticeVersion: z.infer<typeof googleRegistrationSchema>["googleNoticeVersion"] }
);

export async function registerAccount(data: Registration, request: { ip: string; userAgent: string | null }) {
  const acceptedAt = new Date();
  const evidence = {
    action: ConsentAction.GRANT,
    channel: data.kind === "google" ? "google-signup" : "signup",
    ipHash: request.ip === "unknown" ? null : hashIp(request.ip),
    userAgent: request.userAgent?.slice(0, 500) ?? null,
  };
  return db.$transaction(async tx => {
    const user = await tx.user.create({
      data: {
        name: data.name,
        email: data.email,
        passwordHash: data.kind === "password" ? data.passwordHash : null,
        ...(data.kind === "google" ? { googleSubject: data.subject, googleConsentAt: acceptedAt, emailVerifiedAt: acceptedAt } : {}),
        termsAcceptedAt: acceptedAt,
        termsVersion: data.legalVersion,
        accountConsentAt: acceptedAt,
        accountNoticeVersion: data.legalVersion,
        memberships: {
          create: {
            role: Role.OWNER,
            organization: { create: { name: data.organization, slug: `${toSlug(data.organization) || "workspace"}-${crypto.randomUUID().slice(0, 6)}` } },
          },
        },
        consentRecords: {
          createMany: { data: [
            { ...evidence, purpose: ConsentPurpose.TERMS, noticeVersion: data.legalVersion },
            { ...evidence, purpose: ConsentPurpose.ACCOUNT, noticeVersion: data.legalVersion },
            ...(data.kind === "google" ? [{ ...evidence, purpose: ConsentPurpose.GOOGLE_SIGN_IN, noticeVersion: data.googleNoticeVersion }] : []),
          ] },
        },
      },
    });
    if (data.kind === "password" && mailConfigured()) await queueAccountToken(tx, user, "VERIFY_EMAIL");
    return user;
  });
}
