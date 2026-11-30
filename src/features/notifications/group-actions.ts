"use server";

import { revalidatePath } from "next/cache";
import { requireStaff } from "@/lib/auth/session";
import { notificationTopics } from "./templates";

/** Admins rename the groups the template picker shows. */
export async function saveNotificationGroups(fd: FormData) {
  const { db } = await requireStaff(true);
  const titles = Object.keys(notificationTopics).map((id) => ({
    id,
    title: String(fd.get(id) ?? "").trim().slice(0, 60),
  }));
  // A blank name keeps the old title instead of erasing the group.
  const rows = titles.filter(({ title }) => title.length >= 3);
  if (rows.length !== titles.length) return;
  await db.from("notification_template_groups").upsert(rows, { onConflict: "id" });
  revalidatePath("/admin/notifications");
}