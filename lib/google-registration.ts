import { z } from "zod";
import { googleRegistrationSchema } from "@/lib/registration";
import { appUrl, decrypt, safeEqual } from "@/lib/security";

const intentSchema = z.object({
  registration: googleRegistrationSchema,
  expiresAt: z.number(),
  stateCookie: z.string().optional(),
});

export const googleStateCookie = () => `${appUrl().startsWith("https:") ? "__Secure-" : ""}next-auth.state`;

export function readGoogleRegistration(value?: string) {
  if (!value) return null;
  try {
    const parsed = intentSchema.safeParse(JSON.parse(decrypt(value)));
    return parsed.success && parsed.data.expiresAt > Date.now() ? parsed.data : null;
  } catch {
    return null;
  }
}

export function googleRegistrationForCallback(value: string | undefined, stateCookie: string | undefined) {
  const intent = readGoogleRegistration(value);
  return intent?.stateCookie && stateCookie && safeEqual(intent.stateCookie, stateCookie) ? intent.registration : null;
}
