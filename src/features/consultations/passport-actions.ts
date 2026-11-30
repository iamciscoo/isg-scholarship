"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaff, requireUser } from "@/lib/auth/session";
import { nidaNumber } from "@/lib/validation/passport-assistance";
import type { ActionState } from "@/components/forms/action-form";

const page = "/dashboard/consultations";
const staffPaths = (user: string) => [`/admin/cases/${user}`, `/advisor/cases/${user}`];

/** Staff pass the applicant in `user`; applicants act on their own account. */
function staffTarget(fd: FormData) {
  const value = fd.get("user");
  return typeof value === "string" && z.uuid().safeParse(value).success ? value : null;
}

export async function startPassportAssistance(_: ActionState, fd: FormData): Promise<ActionState> {
  const target = staffTarget(fd);
  const { db, role } = target ? await requireStaff() : await requireUser();
  if (!target && (role !== "applicant" || fd.get("consent") !== "on"))
    return { error: "Confirm that ISG can review your passport documents." };
  const { error } = await db.rpc("start_passport_assistance", target ? { p_user: target } : {});
  if (error?.message === "Consultation required")
    return { error: "Start a consultation for this applicant first." };
  if (error) return { error: "Passport assistance could not be started. Please try again." };
  revalidatePath(page);
  if (target) staffPaths(target).forEach((path) => revalidatePath(path));
  return { message: "Passport assistance started." };
}

export async function submitPassportAssistance(_: ActionState, fd: FormData): Promise<ActionState> {
  const target = staffTarget(fd);
  const { db, role } = target ? await requireStaff() : await requireUser();
  if (!target && role !== "applicant") return { error: "Passport assistance is unavailable." };
  const { error } = await db.rpc("submit_passport_assistance", target ? { p_user: target } : {});
  if (error?.message === "Passport files missing")
    return { error: "Upload the four files and add your NIDA number before submitting." };
  if (error?.message === "National ID missing")
    return { error: "Add your NIDA card photo or the NIDA number before submitting." };
  if (error) return { error: "The passport assistance request could not be submitted. Please try again." };
  revalidatePath(page);
  if (target) staffPaths(target).forEach((path) => revalidatePath(path));
  return { message: "Passport assistance submitted." };
}

export async function savePassportNida(_: ActionState, fd: FormData): Promise<ActionState> {
  const target = staffTarget(fd);
  const { db } = target ? await requireStaff() : await requireUser();
  const parsed = nidaNumber().safeParse(fd.get("number") ?? "");
  if (!parsed.success) return { error: "Enter your 20-digit NIDA number." };
  const { error } = await db.rpc(
    "save_passport_nida",
    target ? { p_user: target, p_number: parsed.data } : { p_number: parsed.data },
  );
  if (error?.message === "Passport request unavailable")
    return { error: "The passport request is no longer collecting documents." };
  if (error) return { error: "The NIDA number could not be saved. Please try again." };
  revalidatePath(page);
  if (target) staffPaths(target).forEach((path) => revalidatePath(path));
  return { message: "NIDA number saved." };
}

export async function reviewPassportAssistance(_: ActionState, fd: FormData): Promise<ActionState> {
  const { db } = await requireStaff(true);
  const data = z.object({ user: z.uuid(), approve: z.enum(["yes", "no"]), note: z.string().trim().max(1000) })
    .safeParse({ user: fd.get("user"), approve: fd.get("approve"), note: fd.get("note") });
  if (!data.success) return { error: "Check the passport review details." };
  const { user, approve, note } = data.data;
  if (approve === "no" && !note) return { error: "Explain what the applicant needs to update." };
  const { error } = await db.rpc("review_passport_assistance", { p_user: user, p_approve: approve === "yes", p_note: note });
  if (error) return { error: "The passport review could not be saved. Refresh and try again." };
  revalidatePath(`/admin/cases/${user}`);
  revalidatePath(page);
  return { message: "Passport assistance review saved." };
}
