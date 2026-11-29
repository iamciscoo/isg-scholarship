import { notificationTemplates, notificationTopics, type NotificationTopic, type SavedNotificationTemplate } from "./templates";

const automaticTitles = {
  payments: [
    "Payment receipt to review",
    "Payment receipt reviewed",
    "Consultation receipt approved",
    "New consultation receipt needed",
    "Consultation receipt received",
    "Consultation payment update",
    "Package receipt reviewed",
  ],
  consultations: [
    "Consultation submitted",
    "Consultation received",
    "Consultation supporting file received",
    "Advisor meeting requested",
    "Consultation meeting requested",
    "Consultation meeting scheduled",
    "Consultation meeting completed",
    "Consultation cancelled",
    "Consultation completed",
    "WhatsApp consultation requested",
    "WhatsApp consultation request cancelled",
    "Passport assistance submitted",
    "Passport assistance reviewed",
    "Passport assistance update needed",
  ],
  advisors: ["Advisor assigned", "Your advisor replied", "New advisor enquiry"],
  applications: [
    "Scholarship application unlocked",
    "Application ready to complete",
    "Application form received",
    "Scholarship application reviewed",
    "Scholarship application received",
    "Scholarship application update",
    "Requested application information received",
    "Scholarship package ready to review",
    "Scholarship package quote accepted",
    "Scholarship package shared",
    "Application progress update",
  ],
  documents: ["Application document received", "Application document requested", "Application document reviewed"],
  accounts: ["New student account"],
  other: [],
} satisfies Record<NotificationTopic, string[]>;

const topicByTitle = new Map<string, NotificationTopic>();
for (const [topic, titles] of Object.entries(automaticTitles)) {
  for (const title of titles) topicByTitle.set(title, topic as NotificationTopic);
}
for (const template of notificationTemplates) topicByTitle.set(template.title, template.topic);

export function isNotificationTopic(value: unknown): value is NotificationTopic {
  return typeof value === "string" && Object.hasOwn(notificationTopics, value);
}

export function notificationTopic(title: string, saved: SavedNotificationTemplate[] = []): NotificationTopic {
  return topicByTitle.get(title) ?? saved.find((template) => template.title === title)?.topic ?? "other";
}

export function notificationTitles(topic: NotificationTopic, saved: SavedNotificationTemplate[] = []) {
  const titles = [...topicByTitle].filter(([, itemTopic]) => itemTopic === topic).map(([title]) => title);
  return [...new Set([...titles, ...saved.filter((template) => template.topic === topic).map(({ title }) => title)])];
}

export const categorizedNotificationTitles = [...topicByTitle.keys()];

export const notificationSources = {
  staff: "Staff message",
  automatic: "Automatic alert",
} as const;

export type NotificationSource = keyof typeof notificationSources;

export function isNotificationSource(value: unknown): value is NotificationSource {
  return typeof value === "string" && Object.hasOwn(notificationSources, value);
}
