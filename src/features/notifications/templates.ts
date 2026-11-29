export const notificationTopics = {
  payments: "Payments",
  consultations: "Consultations and meetings",
  advisors: "Advisor contact",
  applications: "Applications",
  documents: "Documents",
  accounts: "Account updates",
  other: "Other messages",
} as const;

export type NotificationTopic = keyof typeof notificationTopics;

type Template = {
  id: string;
  topic: NotificationTopic;
  title: string;
  body: string;
  link?: string;
};

const consultations = "/dashboard/consultations";
const applications = "/dashboard/applications";
const application = "/dashboard/application";

export const notificationTemplates: readonly Template[] = [
  {
    id: "consultation-receipt",
    topic: "payments",
    title: "Upload your consultation payment receipt",
    body: "After making your consultation payment, open Consultations in your ISG account and upload a clear copy of the receipt. We’ll review it and let you know when the payment is verified.",
    link: consultations,
  },
  {
    id: "package-receipt",
    topic: "payments",
    title: "Upload your package payment receipt",
    body: "After making your scholarship package payment, open the relevant package under Applications and upload a clear copy of the receipt for review.",
    link: applications,
  },
  {
    id: "replacement-receipt",
    topic: "payments",
    title: "Please upload a replacement receipt",
    body: "We couldn’t verify your payment from the receipt provided. Please reopen the payment in your ISG account and upload a clearer receipt showing the amount, date and transaction reference.",
  },
  {
    id: "payment-confirmed",
    topic: "payments",
    title: "Payment confirmed",
    body: "We’ve verified your payment. Sign in to your ISG account to see the next step.",
    link: "/dashboard",
  },
  {
    id: "advisor-contact",
    topic: "advisors",
    title: "An advisor will reach out",
    body: "An ISG advisor will contact you using the details in your account to discuss your study goals and next steps. Please check that your phone number is up to date.",
    link: "/dashboard/profile",
  },
  {
    id: "consultation-scheduled",
    topic: "consultations",
    title: "Consultation scheduled",
    body: "Your ISG consultation is scheduled for [date] at [time] ([time zone]).\n\nWe’ll meet via [meeting method]. If you can’t attend, please contact ISG to arrange another time.",
    link: consultations,
  },
  {
    id: "consultation-rescheduled",
    topic: "consultations",
    title: "Consultation rescheduled",
    body: "Your consultation has been moved to [date] at [time] ([time zone]).\n\nWe’ll meet via [meeting method]. Please use this updated time.",
    link: consultations,
  },
  {
    id: "consultation-follow-up",
    topic: "consultations",
    title: "Consultation follow-up",
    body: "Thank you for meeting with ISG. Your next step is to [next step]. Please reach out if you have questions about what we discussed.",
    link: consultations,
  },
  {
    id: "documents-needed",
    topic: "documents",
    title: "Documents needed for your application",
    body: "Please upload the following documents in the Documents tab of your application:\n\n[document list]\n\nMake sure each file is readable and complete.",
    link: application,
  },
  {
    id: "documents-received",
    topic: "documents",
    title: "Application documents received",
    body: "We’ve received your application documents. ISG will review them and contact you if anything needs clarification or replacement.",
    link: application,
  },
  {
    id: "application-information",
    topic: "applications",
    title: "More application information needed",
    body: "We need a few more details before we can continue reviewing your application:\n\n[details needed]\n\nPlease update your application or reply to the review in your ISG account.",
    link: application,
  },
  {
    id: "application-review",
    topic: "applications",
    title: "Your application is under review",
    body: "ISG is reviewing your application. You can check its progress in your account. We’ll contact you if we need more information.",
    link: application,
  },
  {
    id: "application-deadline",
    topic: "applications",
    title: "Application deadline reminder",
    body: "A deadline for your application is approaching on [date]. Please complete [next step] before then so ISG has time to review it.",
    link: application,
  },
  {
    id: "profile-update",
    topic: "accounts",
    title: "Please update your ISG profile",
    body: "Please sign in and review your profile details, especially your phone number and country of residence. Up-to-date information helps us contact you about your application.",
    link: "/dashboard/profile",
  },
];

export function notificationTemplate(id: string) {
  return notificationTemplates.find((template) => template.id === id);
}

export function hasTemplatePlaceholders(body: string) {
  return /\[(date|time|time zone|meeting method|next step|document list|details needed)\]/i.test(body);
}
