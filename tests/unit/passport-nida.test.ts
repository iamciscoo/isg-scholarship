import { expect, it } from "vitest";
import { formatNida, nidaNumber, passportFiles } from "@/lib/validation/passport-assistance";

const printed = "20030222 23101 00001 25";

it("takes the NIDA number as printed and rejects anything short of 20 digits", () => {
  expect(nidaNumber().parse(printed)).toBe(printed.replace(/\D/g, ""));
  expect(nidaNumber().safeParse("20030222 23101").success).toBe(false);
  expect(formatNida(printed.replace(/\D/g, ""))).toBe(printed);
  // The card replaces one of the four uploads, so the number is not a fifth file.
  expect(passportFiles).toHaveLength(4);
});
