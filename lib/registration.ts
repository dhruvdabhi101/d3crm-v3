import { z } from "zod";
import { validPassword } from "./security.ts";
import { googleSignInNoticeVersion, legalVersion } from "./legal.ts";

const signupDetails = z.object({
  name: z.string().trim().min(2).max(80),
  organization: z.string().trim().min(2).max(100),
  acceptedTerms: z.literal(true),
  accountConsent: z.literal(true),
  legalVersion: z.literal(legalVersion),
});

export const registrationSchema = signupDetails.extend({
  email: z.string().trim().email().max(254).transform(value => value.toLowerCase()),
  password: z.string().refine(validPassword, "Use at least 8 characters and at most 72 bytes."),
});

export const googleRegistrationSchema = signupDetails.extend({
  method: z.literal("google"),
  googleConsent: z.literal(true),
  googleNoticeVersion: z.literal(googleSignInNoticeVersion),
});

export const googleRegistrationCookie = "d3crm-google-registration";
export const googleRegistrationLifetime = 600;
