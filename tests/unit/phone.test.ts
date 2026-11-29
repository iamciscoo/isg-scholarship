import { expect, it } from "vitest";
import { normalizePhone, optionalPhone, phoneNumber } from "@/lib/validation/phone";

const spaced = "+255 712 345 678";
const digitsOnly = "+" + spaced.replace(/\D/g, "");

it("keeps phone numbers in one international shape so WhatsApp links resolve", () => {
  expect(normalizePhone(spaced)).toBe(digitsOnly);
  expect(phoneNumber().parse(spaced)).toBe(digitsOnly);
  expect(phoneNumber().safeParse("(255) 712-345-678").success).toBe(false);
  expect(phoneNumber().safeParse("0712345678").success).toBe(false);
  expect(optionalPhone().parse("")).toBe("");
  expect(optionalPhone().safeParse("442079460958").success).toBe(false);
});
