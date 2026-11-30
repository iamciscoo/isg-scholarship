import { fullApplicationStatusLabel } from "@/lib/validation/application-review";

type CaseProgress = {
  payment_status: string;
  completed_at: string | null;
  current_declaration_id: string | null;
  application_status: string | null;
};

export const receiptLabels: Record<string, string> = {
  awaiting_receipt: "Payment needed",
  pending_verification: "Receipt under review",
  verified: "Receipt approved",
  rejected: "Receipt rejected",
};

/** Green once verified, amber while money is still owed or a receipt bounced. */
export function receiptTone(status: string) {
  if (status === "verified") return "confirmed";
  if (status === "pending_verification") return "";
  return "attention";
}

export function consultationProgress(
  consultation: CaseProgress | null,
  {
    hasDraft = false,
    assignedPackage = null,
  }: { hasDraft?: boolean; assignedPackage?: { id: string; package_state: string } | null } = {},
) {
  const payment = consultation?.payment_status;
  const application = consultation?.current_declaration_id
    ? fullApplicationStatusLabel(consultation.application_status || "submitted")
    : consultation?.completed_at
      ? "Unlocked"
      : "Locked";
  const stages = {
    consultation: !consultation
      ? hasDraft
        ? "Draft"
        : "Not started"
      : consultation.completed_at
        ? "Complete"
        : payment === "verified"
          ? "Approved"
          : "Submitted",
    receipt: payment ? receiptLabels[payment] : "Not due",
    application,
  };
  const consultationUrl = "/dashboard/consultations";
  const applicationUrl = "/dashboard/application";
  const step = (stage: string, action: string, href: string, label: string) => ({
    ...stages,
    stage,
    action,
    href,
    label,
  });
  if (!consultation) {
    const label = hasDraft ? "Continue consultation" : "Start consultation";
    return step("Consultation", `${label} to tell ISG about your study goals.`, "/consultation", label);
  }
  if (payment === "awaiting_receipt" || payment === "rejected")
    return step(
      "Payment",
      payment === "rejected"
        ? "Read the feedback and upload a replacement receipt."
        : "Pay the consultation fee and upload your receipt.",
      `${consultationUrl}#consultation-payment`,
      "Upload receipt",
    );
  if (payment === "pending_verification")
    return step(
      "Receipt review",
      "ISG is reviewing your receipt.",
      `${consultationUrl}#consultation-payment`,
      "View receipt",
    );
  if (!assignedPackage && !consultation.completed_at)
    return step(
      "Consultation",
      "ISG will contact you on WhatsApp and assign a suitable package.",
      consultationUrl,
      "View consultation",
    );
  if (assignedPackage && assignedPackage.package_state !== "paid")
    return step(
      "Package payment",
      assignedPackage.package_state === "pending_verification"
        ? "ISG is reviewing your package receipt."
        : "Pay your assigned package fee and upload the receipt.",
      `/dashboard/applications/${assignedPackage.id}`,
      assignedPackage.package_state === "pending_verification" ? "View receipt" : "Upload package receipt",
    );
  if (!consultation.current_declaration_id)
    return step(
      "Scholarship application",
      "Complete the form and attach your documents.",
      applicationUrl,
      "Open application",
    );
  if (consultation.application_status === "needs_information")
    return step(
      "Information requested",
      "Review ISG’s request and add the missing information.",
      applicationUrl,
      "Respond to request",
    );
  return step(
    application,
    ["approved", "declined", "accepted", "rejected", "completed", "cancelled"].includes(
      consultation.application_status || "",
    )
      ? "Open your application for ISG’s decision and next steps."
      : "Check your application for progress updates from ISG.",
    applicationUrl,
    "View application",
  );
}
