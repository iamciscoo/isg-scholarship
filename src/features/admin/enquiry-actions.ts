"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import type { ActionState } from "@/components/forms/action-form";
import { requireStaff } from "@/lib/auth/session";
import { wakeNotifications } from "@/server/services/notification-delivery";

export async function replyToEnquiry(_: ActionState, fd: FormData): Promise<ActionState> {
  const { db } = await requireStaff(true);
  const parsed = z
    .object({ id: z.uuid(), body: z.string().trim().min(5).max(2000) })
    .safeParse({ id: fd.get("id"), body: fd.get("body") });
  if (!parsed.success) return { error: "Write a reply of 5 to 2,000 characters." };
  const { data, error } = await db.rpc("reply_to_contact_enquiry", {
    p_enquiry: parsed.data.id,
    p_body: parsed.data.body,
  });
  if (error?.message === "Enquiry unavailable")
    return { error: "This enquiry no longer exists. Refresh the inbox." };
  if (error) return { error: "The reply could not be sent. Please try again." };
  // Fire the email now instead of waiting for the daily cron.
  wakeNotifications();
  revalidatePath("/admin/enquiries");
  return {
    message:
      (data as { channel?: string } | null)?.channel === "account"
        ? "Reply sent to their ISG account and by email."
        : "Reply sent by email.",
  };
}

export async function deleteContactEnquiry(_: ActionState, fd: FormData): Promise<ActionState> {
  const { db } = await requireStaff(true);
  const id = z.uuid().safeParse(fd.get("id"));
  if (!id.success) return { error: "Choose an enquiry to delete." };
  const { error } = await db.rpc("delete_contact_enquiry", { p_id: id.data });
  if (error) return { error: "The enquiry could not be deleted. Refresh the inbox and try again." };
  revalidatePath("/admin/enquiries");
  return { message: "Enquiry deleted." };
}
