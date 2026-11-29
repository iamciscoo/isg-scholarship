"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { LoadingDots } from "@/components/ui/loading-dots";
import { Turnstile } from "@/components/forms/turnstile";
import { contactSchema } from "./schema";
import { site } from "@/config/site";
import { requestId } from "@/lib/request-id";
import { phoneExample } from "@/lib/validation/phone";
import { Text } from "@/lib/i18n/workspace-text";
export function ContactForm({
  enabled,
  topic,
  nonce,
  challengeRequired,
}: {
  enabled: boolean;
  topic: string;
  nonce?: string;
  challengeRequired: boolean;
}) {
  const [token, setToken] = useState("");
  const onToken = useCallback((v: string) => setToken(v), []);
  const [key] = useState(requestId);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const done = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (sent) done.current?.scrollIntoView({ block: "center" });
  }, [sent]);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const fd = new FormData(event.currentTarget);
    const parsed = contactSchema.safeParse({
      name: fd.get("name"),
      email: fd.get("email"),
      whatsapp: fd.get("whatsapp"),
      topic: fd.get("topic"),
      message: fd.get("message"),
      consent: fd.get("consent") === "on",
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0].message);
      return;
    }
    setPending(true);
    try {
      const r = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          data: parsed.data,
          idempotencyKey: key,
          turnstileToken: token,
          website: fd.get("website"),
        }),
      });
      const result = await r.json();
      if (!r.ok) throw new Error(result.error);
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Please try again later.");
      setToken("");
      setResetKey((v) => v + 1);
    } finally {
      setPending(false);
    }
  }
  if (sent)
    return (
      <div role="status" className="content-panel" ref={done}>
        <h2>
          <Text>{"Your message is with us."}</Text>
        </h2>
        <p>
          <Text>
            {
              "Your enquiry has been saved securely for ISG to review. We’ll use the email you provided to respond."
            }
          </Text>
        </p>
      </div>
    );
  return (
    <form className="form-stack" onSubmit={submit}>
      <div className="field">
        <label htmlFor="contact-name">
          <Text>{"Your name"}</Text>
        </label>
        <input name="name" id="contact-name" autoComplete="name" required maxLength={160} />
      </div>
      <div className="field">
        <label htmlFor="contact-email">
          <Text>{"Email address"}</Text>
        </label>
        <input type="email" name="email" id="contact-email" autoComplete="email" required maxLength={254} />
      </div>
      <div className="field">
        <label htmlFor="contact-whatsapp">
          <Text>{"WhatsApp number"}</Text>
        </label>
        <input
          type="tel"
          name="whatsapp"
          id="contact-whatsapp"
          autoComplete="tel"
          inputMode="tel"
          placeholder={phoneExample}
          maxLength={20}
        />
      </div>
      <div className="field">
        <label htmlFor="contact-topic">
          <Text>{"What would you like to discuss?"}</Text>
        </label>
        <select name="topic" id="contact-topic" defaultValue={topic}>
          {["General enquiry", "Consultation", "Service fees", "Privacy request"].map((value) => (
            <option key={value} value={value}>
              <Text>{value}</Text>
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="contact-message">
          <Text>{"Your message"}</Text>
        </label>
        <textarea id="contact-message" name="message" required minLength={10} maxLength={2000} />
        <span className="field-help">
          <Text>{"Please don’t send identity documents, academic records or payment details here."}</Text>
        </span>
      </div>
      <label className="checkbox-field">
        <input type="checkbox" name="consent" required />
        <Text>{"I agree to ISG using these details to respond to this enquiry."}</Text>
      </label>
      <div className="honeypot" aria-hidden="true">
        <input name="website" tabIndex={-1} aria-label="Website" autoComplete="off" />
      </div>
      {challengeRequired && (
        <Turnstile action="contact" onToken={onToken} nonce={nonce} resetKey={resetKey} />
      )}
      {error && (
        <p className="notice notice-error" role="alert">
          {error}
        </p>
      )}
      {!enabled && (
        <p role="status">
          <Text>{"Online enquiries are temporarily unavailable. Email"}</Text>{" "}
          <a href={`mailto:${site.email}`}>{site.email}</a> <Text>{"for help."}</Text>
        </p>
      )}
      <Button disabled={!enabled || pending || (challengeRequired && !token)}>
        {pending ? (
          <>
            <Text>{"Sending"}</Text>
            <LoadingDots />
          </>
        ) : (
          <Text>{"Send enquiry"}</Text>
        )}
      </Button>
    </form>
  );
}
