"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { googleSignInEnabled } from "@/lib/auth";
import { db } from "@/lib/db";
import { grantGoogleConsent, withdrawGoogleConsent } from "@/lib/google-sign-in";
import { googleSignInNoticeVersion } from "@/lib/legal";
import { getCurrentContext } from "@/lib/permissions";
import { rateLimit } from "@/lib/rate-limit";
import { RequestError } from "@/lib/security";

const consentInput = z.object({
  intent: z.enum(["grant", "withdraw"]),
  noticeVersion: z.literal(googleSignInNoticeVersion),
});

export async function changeGoogleConsent(input: unknown) {
  const { session, user } = await getCurrentContext();
  try {
    await rateLimit("google-consent", user.id, 10, 900);
    const parsed = consentInput.safeParse(input);
    if (!parsed.success) return { error: "Reload Settings to review the current Google sign-in notice." };

    if (parsed.data.intent === "grant") {
      if (!googleSignInEnabled) return { error: "Google sign-in is currently unavailable." };
      if (!user.emailVerifiedAt) return { error: "Verify your d3CRM email before connecting Google." };
      if (!user.accountConsentAt) return { error: "Review your account consent in Privacy settings before connecting Google." };
      if (!await grantGoogleConsent(session.user)) return { error: "Sign in again before connecting Google." };
    } else {
      await db.$transaction(tx => withdrawGoogleConsent(tx, user.id));
    }
    revalidatePath("/settings");
    return { success: true };
  } catch (error) {
    if (error instanceof RequestError) return { error: error.message };
    throw error;
  }
}
