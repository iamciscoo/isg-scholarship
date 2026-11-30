import { site } from "@/config/site";

// Order is the order groups appear in every picker: consultations first, payments second.
export const notificationTopics = {
  consultations: "Consultations and meetings",
  payments: "Payments",
  advisors: "Advisor contact",
  applications: "Applications",
  documents: "Documents",
  accounts: "Account updates",
  other: "Other messages",
} as const;

export type NotificationGroupTitles = Partial<Record<keyof typeof notificationTopics, string>>;

/** Admins can rename a group; the built-in label is the fallback. */
export function groupTitle(
  groups: NotificationGroupTitles | undefined,
  id: keyof typeof notificationTopics,
) {
  return groups?.[id]?.trim() || notificationTopics[id];
}

export type NotificationTopic = keyof typeof notificationTopics;

export type NotificationTemplate = {
  id: string;
  topic: NotificationTopic;
  title: string;
  body: string;
  link?: string;
};

export type SavedNotificationTemplate = Omit<NotificationTemplate, "link">;

const consultations = "/dashboard/consultations";
const applications = "/dashboard/applications";
const application = "/dashboard/application";
const whatsappCall = "For WhatsApp calls, your advisor will use the number saved in your ISG profile. Please check that it includes your country code (for example, +255 for Tanzania).";

export const notificationTemplates: readonly NotificationTemplate[] = [
  {
    id: "consultation-receipt",
    topic: "payments",
    title: "Upload your consultation payment receipt",
    body: "When you’ve made the consultation payment, please upload a clear copy of your receipt under Consultations in your ISG account. We’ll review it and let you know once we’ve verified the payment.",
    link: consultations,
  },
  {
    id: "package-receipt",
    topic: "payments",
    title: "Upload your package payment receipt",
    body: "When your scholarship package payment is complete, please open the package under Applications and upload a clear copy of your receipt. Thank you for helping us verify your payment.",
    link: applications,
  },
  {
    id: "replacement-receipt",
    topic: "payments",
    title: "Please upload a replacement receipt",
    body: "Thank you for sending your receipt. We need a clearer copy to verify the payment. When you have a moment, please upload a replacement showing the amount, date and transaction reference in your ISG account.",
  },
  {
    id: "payment-confirmed",
    topic: "payments",
    title: "Payment confirmed",
    body: "Thank you for sending your receipt. We’ve verified your payment. Your ISG account shows what to do next, and our team is happy to help if you have any questions.",
    link: "/dashboard",
  },
  {
    id: "advisor-contact",
    topic: "advisors",
    title: "An advisor will reach out",
    body: "An ISG advisor will contact you on WhatsApp to discuss your study goals and next steps. Please check that the phone number in your ISG profile is registered on WhatsApp and includes your country code (for example, +255 for Tanzania).",
    link: "/dashboard/profile",
  },
  {
    id: "consultation-scheduled",
    topic: "consultations",
    title: "Consultation scheduled",
    body: `We’ve arranged your ISG consultation for [date] at [time] ([time zone]). We’ll meet via [meeting method].\n\n${whatsappCall}\n\nIf this time is inconvenient, please let us know and we’ll help arrange another time.`,
    link: consultations,
  },
  {
    id: "consultation-rescheduled",
    topic: "consultations",
    title: "Consultation rescheduled",
    body: `Thank you for your flexibility. Your consultation is now scheduled for [date] at [time] ([time zone]), via [meeting method].\n\n${whatsappCall}\n\nPlease let us know if you’re unable to make the new time.`,
    link: consultations,
  },
  {
    id: "consultation-follow-up",
    topic: "consultations",
    title: "Consultation follow-up",
    body: "Thank you for meeting with us. As discussed, your next step is to [next step]. We’re happy to clarify anything from your consultation as you prepare.",
    link: consultations,
  },
  {
    id: "consultation-completed",
    topic: "consultations",
    title: "Consultation completed",
    body: "Thank you for meeting with us. Your ISG consultation is complete. We appreciate the opportunity to discuss your study goals and are happy to help if you have questions about the next steps we discussed.",
    link: consultations,
  },
  {
    id: "documents-needed",
    topic: "documents",
    title: "Documents needed for your application",
    body: "To help us move your application forward, please upload the following documents in the Documents tab of your application:\n\n[document list]\n\nPlease check that each file is complete and readable. We’re happy to help if you’re unsure what to provide.",
    link: application,
  },
  {
    id: "documents-received",
    topic: "documents",
    title: "Application documents received",
    body: "Thank you for uploading your documents. We’ve received them and will review them with your application. We’ll get in touch if we need any clarification or a replacement.",
    link: application,
  },
  {
    id: "application-information",
    topic: "applications",
    title: "More application information needed",
    body: "Thank you for your application. To continue our review, could you please provide the following details?\n\n[details needed]\n\nYou can add them to your application or reply to the review in your ISG account.",
    link: application,
  },
  {
    id: "application-review",
    topic: "applications",
    title: "Your application is under review",
    body: "Thank you for submitting your application. Our team is reviewing it and will contact you if we need any further information. You can follow its progress in your ISG account whenever it’s convenient.",
    link: application,
  },
  {
    id: "application-completed",
    topic: "applications",
    title: "Application completed",
    body: "Thank you for completing your application with ISG. You can find your latest application status under Applications in your ISG account. We’ll be in touch if there’s a further step for you to take.",
    link: applications,
  },
  {
    id: "application-deadline",
    topic: "applications",
    title: "Application deadline reminder",
    body: "A reminder that your application deadline is [date]. Please complete [next step] before then so our team has time to review it. If you’re having trouble completing this step, please get in touch as early as you can.",
    link: application,
  },
  {
    id: "profile-update",
    topic: "accounts",
    title: "Please update your ISG profile",
    body: "When you have a moment, please review your ISG profile and confirm that your country of residence and WhatsApp number are up to date. Please include your country code (for example, +255 for Tanzania) so we can reach you about your application.",
    link: "/dashboard/profile",
  },
];

export function notificationTemplate(id: string) {
  return notificationTemplates.find((template) => template.id === id);
}

export function notificationDraft(id: string) {
  const template = notificationTemplate(id);
  if (!template) return "";
  return [
    "Dear Applicant,",
    template.body,
    `If you have any questions, you’re welcome to message the ISG team on WhatsApp at ${site.whatsappNumber}.`,
    "Kind regards,\nInternational Scholarship Gateway",
  ].join("\n\n");
}

export function availableNotificationTemplates(saved: SavedNotificationTemplate[]) {
  const defaults = notificationTemplates.map((template) => ({
    ...template,
    body: saved.find(({ id }) => id === template.id)?.body ?? notificationDraft(template.id),
  }));
  return [...defaults, ...saved.filter(({ id }) => !notificationTemplate(id))];
}

export function hasTemplatePlaceholders(body: string) {
  return /\[(date|time|time zone|meeting method|next step|document list|details needed)\]/i.test(body);
}
