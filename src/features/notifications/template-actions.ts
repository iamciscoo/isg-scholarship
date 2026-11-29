"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaff } from "@/lib/auth/session";
import { categorizedNotificationTitles, isNotificationTopic } from "./history-types";
import { notificationTemplate } from "./templates";

const schema = z.object({
  id: z.string().min(1).max(64),
  title: z.string().trim().max(120),
  topic: z.custom(isNotificationTopic),
  body: z.string().trim().min(5).max(2000),
});

export async function saveNotificationTemplate(input: unknown) {
  const { db, user } = await requireStaff(true);
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { error: "Check the template title and message." };
  const { id, title, topic, body } = parsed.data;
  const metadata = { body, updated_by: user.id, updated_at: new Date().toISOString() };
  const preset = notificationTemplate(id);
  const table = db.from("notification_message_templates");
  let templateId = id;
  if (id === "custom") {
    if (title.length < 3 || categorizedNotificationTitles.some((name) => name.toLowerCase() === title.toLowerCase()))
      return { error: "Choose a unique template title with at least 3 characters." };
    templateId = randomUUID();
  } else if (!preset && !z.uuid().safeParse(id).success) {
    return { error: "Check the template title and message." };
  }
  const write = id === "custom"
    ? table.insert({ id: templateId, title, topic, ...metadata })
    : preset
      ? table.upsert({ id, title: preset.title, topic: preset.topic, ...metadata })
      : table.update(metadata).eq("id", id);
  const { data, error } = await write.select("id").single();
  if (error?.code === "23505") return { error: "A template with this title already exists." };
  if (error || !data) return { error: "The template could not be saved. Please try again." };
  revalidatePath("/admin/notifications");
  return { id: templateId };
}
