import { z } from "zod";

/** One shape everywhere, so wa.me links resolve without guessing a country. */
export const phoneExample = "+255 712 345 678";
export const phoneMessage = `Start with your country code, e.g. ${phoneExample}.`;
const e164 = /^\+[1-9]\d{7,14}$/;

export function normalizePhone(value: unknown) {
  const raw = String(value ?? "").trim();
  if (!raw) return "";
  const digits = raw.replace(/\D/g, "");
  return raw.startsWith("+") ? `+${digits}` : digits;
}

export const phoneNumber = (message = phoneMessage) =>
  z
    .string()
    .trim()
    .transform(normalizePhone)
    .refine((value) => e164.test(value), { message });

export const optionalPhone = (message = phoneMessage) =>
  z.union([z.literal(""), phoneNumber(message)]);
