import type { Metadata } from "next";
import { headers } from "next/headers";
import { PageHero } from "@/components/public/page-hero";
import { ContactForm } from "@/features/contact/contact-form";
import { contactConfigured, contactChallengeRequired } from "@/lib/supabase/config";
import { getWorkspaceText } from "@/lib/i18n/server";
export const metadata: Metadata = { title: "Speak with an advisor", alternates: { canonical: "/contact" } };
export default async function Contact({ searchParams }: { searchParams: Promise<{ topic?: string }> }) {
  const query = await searchParams;
  const t = await getWorkspaceText();
  const topic =
    query.topic === "privacy"
      ? "Privacy request"
      : query.topic === "fees"
        ? "Service fees"
        : query.topic === "consultation"
          ? "Consultation"
          : "General enquiry";
  return (
    <>
      <PageHero
        image="/images/study-2.webp"
        label={t("Let’s talk")}
        title={t("Every journey starts with a question.")}
        description={t("Tell us what’s on your mind. We’ll help you understand your next step.")}
      />
      <div className="container page-body contact-layout">
        <div className="contact-info">
          <h2>{t("Speak with ISG.")}</h2>
        </div>
        <ContactForm
          enabled={contactConfigured()}
          challengeRequired={contactChallengeRequired()}
          topic={topic}
          nonce={(await headers()).get("x-nonce") || undefined}
        />
      </div>
    </>
  );
}
