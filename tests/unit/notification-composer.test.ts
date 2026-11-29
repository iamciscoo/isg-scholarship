import { beforeEach, expect, it, vi } from "vitest";
import { publishNotification } from "@/features/notifications/actions";
import { site } from "@/config/site";
import { notificationDraft, notificationTemplates } from "@/features/notifications/templates";
import {
  isNotificationSource,
  isNotificationTopic,
  notificationTitles,
  notificationTopic,
} from "@/features/notifications/history-types";

const rpc = vi.hoisted(() => vi.fn());
vi.mock("@/lib/auth/session", () => ({ requireStaff: async () => ({ db: { rpc } }) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/server/services/notification-delivery", () => ({ wakeNotifications: vi.fn() }));

const recipient = "90000000-0000-4000-8000-000000000001";
function message(changes: Record<string, string> = {}) {
  const data = new FormData();
  for (const [key, value] of Object.entries({
    template: "consultation-receipt",
    body: "Open Consultations to upload your payment receipt.",
    audience: "single",
    recipient,
    request: "90000000-0000-4000-8000-000000000002",
    ...changes,
  })) data.set(key, value);
  return data;
}

beforeEach(() => {
  rpc.mockReset();
  rpc.mockResolvedValue({ error: null });
});

it("publishes a preset title and destination with the edited message", async () => {
  const result = await publishNotification({}, message({
    title: "changed title", link: "https://elsewhere.invalid", email: "on",
  }));
  expect(result.message).toBeDefined();
  expect(rpc).toHaveBeenCalledWith("publish_account_notification", expect.objectContaining({
    p_title: "Upload your consultation payment receipt",
    p_link: "/dashboard/consultations",
    p_body: "Open Consultations to upload your payment receipt.",
    p_recipient: recipient,
    p_include_message: true,
  }));
});

it("keeps a custom title when composing without a preset link", async () => {
  await publishNotification({}, message({ template: "custom", title: "Office hours changed" }));
  expect(rpc).toHaveBeenCalledWith("publish_account_notification", expect.objectContaining({
    p_title: "Office hours changed",
    p_link: "",
  }));
  expect(rpc.mock.calls[0][1]).not.toHaveProperty("p_include_message");
});

it("rejects template details that have not been filled in", async () => {
  expect(await publishNotification({}, message({
    template: "consultation-scheduled",
    body: "Your consultation is on Monday at [time] ([time zone]).",
  }))).toEqual({ error: "Replace the bracketed details before publishing." });
  expect(rpc).not.toHaveBeenCalled();
});

it("never interprets a missing individual recipient as a broadcast", async () => {
  expect((await publishNotification({}, message({ recipient: "" }))).error).toBeTruthy();
  expect(rpc).not.toHaveBeenCalled();
});

it("groups known automatic alerts and preset messages into the same categories", () => {
  expect(notificationTitles("consultations")).toEqual(expect.arrayContaining([
    "Consultation submitted",
    "Consultation scheduled",
  ]));
  expect(notificationTopic("Payment receipt to review")).toBe("payments");
  expect(notificationTopic("Upload your package payment receipt")).toBe("payments");
  expect(notificationTopic("Office hours changed")).toBe("other");
  expect(isNotificationTopic(["payments"])).toBe(false);
  expect(isNotificationSource("unrecognized")).toBe(false);
});

it("starts every template with a greeting and includes the public WhatsApp number", () => {
  for (const { id } of notificationTemplates) {
    const draft = notificationDraft(id);
    expect(draft).toMatch(/^Dear Applicant,\n\n/);
    expect(draft).toContain(`WhatsApp at ${site.whatsappNumber}`);
    expect(draft).toContain("Kind regards,");
    expect(draft.length).toBeLessThan(2000);
  }
  expect(notificationDraft("advisor-contact")).toContain("includes your country code");
  expect(notificationDraft("consultation-scheduled")).toContain("the number saved in your ISG profile");
});
