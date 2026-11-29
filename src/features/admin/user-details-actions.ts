"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireStaff } from "@/lib/auth/session";
import { adminClient } from "@/lib/supabase/admin";
import { phoneMessage, phoneNumber } from "@/lib/validation/phone";
import type { ActionState } from "@/components/forms/action-form";

export async function saveUserDetails(_: ActionState, fd: FormData): Promise<ActionState> {
  const { db } = await requireStaff(true);
  const input = z
    .object({
      user: z.uuid(),
      firstName: z.string().trim().min(1, "Enter the first name.").max(80),
      lastName: z.string().trim().min(1, "Enter the last name.").max(80),
      email: z.email("Enter a valid email address.").trim().toLowerCase().max(254),
      phone: phoneNumber(),
      nationality: z.string().trim().max(80),
      residence: z.string().trim().max(80),
    })
    .safeParse({
      user: fd.get("user"),
      firstName: fd.get("firstName"),
      lastName: fd.get("lastName"),
      email: fd.get("email"),
      phone: fd.get("phone"),
      nationality: fd.get("nationality"),
      residence: fd.get("residence"),
    });
  if (!input.success) return { error: input.error.issues[0].message };
  const { user, firstName, lastName, email, phone, nationality, residence } = input.data;

  const { error } = await db.rpc("admin_update_user_details", {
    p_user: user,
    p_first: firstName,
    p_last: lastName,
    p_phone: phone,
    p_nationality: nationality,
    p_residence: residence,
  });
  if (error)
    return {
      error:
        error.message === "Start with your country code"
          ? phoneMessage
          : "The details could not be saved. Refresh the page and try again.",
    };

  const admin = adminClient();
  const account = await admin.auth.admin.getUserById(user);
  if (account.data.user?.email?.toLowerCase() !== email) {
    const { error: mailError } = await admin.auth.admin.updateUserById(user, { email, email_confirm: true });
    if (mailError) return { error: "The details saved, but the email address could not be changed." };
  }
  revalidatePath(`/admin/users/${user}`);
  revalidatePath("/admin/users");
  return { message: "User details saved." };
}
