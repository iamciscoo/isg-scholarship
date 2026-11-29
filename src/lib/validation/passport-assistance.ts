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
} as const;

type PassportCategory = keyof typeof passportRequirements;

export function isPassportCategory(value: string): value is PassportCategory {
  return Object.hasOwn(passportRequirements, value);
}

export function passportUploadsOpen(status: string) {
  return status === "collecting" || status === "needs_update";
}
