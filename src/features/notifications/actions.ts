"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireStaff } from "@/lib/auth/session";
import { wakeNotifications } from "@/server/services/notification-delivery";
import { hasTemplatePlaceholders, notificationTemplate } from "./templates";
export type NotificationState = { error?: string; message?: string; publishedAt?: number };
export async function publishNotification(
  _previous: NotificationState,
  fd: FormData,
): Promise<NotificationState> {
  const { db } = await requireStaff(true);
  const parsed = z
    .object({
      template: z.string().min(1).max(64),
      title: z.string().trim().min(3).max(120).optional(),
      body: z.string().trim().min(5).max(2000),
      audience: z.enum(["single", "all"]),
      recipient: z.union([z.literal(""), z.uuid()]),
      request: z.uuid(),
      email: z.literal("on").optional(),
    })
    .safeParse(Object.fromEntries(fd));
  const invalid = { error: "Check the title, message and recipient." };
  if (!parsed.success) return invalid;
  const p = parsed.data;
  const preset = notificationTemplate(p.template);
  let template = preset;
  if (!preset && z.uuid().safeParse(p.template).success) {
    const saved = await db.from("notification_message_templates").select("id,title,topic,body").eq("id", p.template).maybeSingle();
    if (saved.error) return { error: "The selected template could not be loaded. Please try again." };
    template = saved.data ?? undefined;
  }
  const title = p.template === "custom" ? p.title : template?.title;
  if (!title || (p.audience === "single" && !p.recipient)) return invalid;
  if (template && hasTemplatePlaceholders(p.body))
    return { error: "Replace the bracketed details before publishing." };

  const { error } = await db.rpc("publish_account_notification", {
    p_title: title,
    p_body: p.body,
    p_link: template?.link ?? "",
    p_recipient: p.audience === "all" ? null : p.recipient,
    p_request: p.request,
    p_email: p.email === "on",
    ...(p.email === "on" ? { p_include_message: true } : {}),
  });
  if (error) return { error: "The notification could not be published. Check the recipient and try again." };
  if (p.email === "on") wakeNotifications();
  revalidatePath("/admin/notifications");
  return {
    publishedAt: Date.now(),
    message: p.email === "on"
      ? "Notification published. Email alerts are queued for confirmed addresses."
      : "Notification published. It is now available in the recipients’ ISG accounts.",
  };
}
