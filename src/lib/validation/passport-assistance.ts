import { z } from "zod";

export const passportRequirements = {
  passport_fee_receipt: {
    label: "Passport assistance payment receipt",
    detail: "Upload the receipt for the TZS 300,000 ISG passport assistance payment.",
  },
  passport_applicant_proof: {
    label: "Applicant’s birth or citizenship document",
    detail: "Upload your birth certificate, affidavit of birth or certificate of naturalization, as applicable.",
  },
  passport_parent_proof: {
    label: "Parent’s identity or citizenship document",
    detail: "Upload a parent’s birth certificate, affidavit of birth, certificate of naturalization or national identity card.",
  },
  passport_photo: {
    label: "Passport-size photo",
    detail: "Upload one recent, clear passport-size photo with a light blue background.",
  },
  passport_national_id: {
    label: "National identification card (NIDA)",
    detail: "Upload a clear photo or scan of your NIDA card.",
  },
} as const;

type PassportCategory = keyof typeof passportRequirements;

/** The four files plus either the NIDA card or its number. */
export const passportFiles = Object.keys(passportRequirements).filter(
  (key) => key !== "passport_national_id",
) as PassportCategory[];

export function isPassportCategory(value: string): value is PassportCategory {
  return Object.hasOwn(passportRequirements, value);
}

/** NIDA numbers print as 20030222 23101 00001 25 — 20 digits, spaces are decoration. */
export function normalizeNida(value: string) {
  return value.replace(/\D/g, "");
}

export function nidaNumber() {
  return z.string().transform(normalizeNida).refine((value) => value.length === 20, {
    message: "Enter your 20-digit NIDA number.",
  });
}

/** Groups digits 8-5-5-2 as they are typed: 20030222 23101 00001 25. */
export function formatNida(value: string) {
  const digits = normalizeNida(value).slice(0, 20);
  return [digits.slice(0, 8), digits.slice(8, 13), digits.slice(13, 18), digits.slice(18, 20)]
    .filter(Boolean)
    .join(" ");
}

export function passportUploadsOpen(status: string) {
  return status === "collecting" || status === "needs_update";
}
