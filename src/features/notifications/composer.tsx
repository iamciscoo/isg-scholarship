"use client";
import { Text, useWorkspaceText } from "@/lib/i18n/workspace-text";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { LoadingDots } from "@/components/ui/loading-dots";
import { publishNotification } from "./actions";
import { hasTemplatePlaceholders, notificationTemplate, notificationTemplates, notificationTopics } from "./templates";

const templateGroups = Object.entries(notificationTopics).flatMap(([topic, label]) => {
  const templates = notificationTemplates.filter((template) => template.topic === topic);
  return templates.length ? [{ label, templates }] : [];
});
export function NotificationComposer({
  recipients,
  requestId,
}: {
  recipients: { id: string; name: string }[];
  requestId: string;
}) {
  const translate = useWorkspaceText();
  const [state, action, pending] = useActionState(publishNotification, {});
  const [request] = useState(requestId);
  const [audience, setAudience] = useState("single");
  const [recipient, setRecipient] = useState("");
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [titleChoice, setTitleChoice] = useState("");
  const [customTitle, setCustomTitle] = useState("");
  const [body, setBody] = useState("");
  const needsDetails = Boolean(notificationTemplate(titleChoice)) && hasTemplatePlaceholders(body);
  const matches = recipients
    .filter((p) => p.name.toLowerCase().includes(search.trim().toLowerCase()))
    .slice(0, 6);
  return (
    <form action={action} className="form-stack">
      <input type="hidden" name="request" value={request} />
      <label>
        <Text>{"Audience"}</Text>
        <select
          name="audience"
          value={audience}
          onChange={(e) => setAudience(e.target.value)}
          disabled={Boolean(state.message)}
        >
          <option value="single">
            <Text>{"One account"}</Text>
          </option>
          <option value="all">
            <Text>{"All active accounts"}</Text>
          </option>
        </select>
      </label>
      {audience === "all" ? (
        <>
          <input type="hidden" name="recipient" value="" />
          <p className="notice">
            <Text>
              {
                "This message will appear in every active account, including accounts created later."
              }
            </Text>
          </p>
        </>
      ) : (
        <div
          className="field"
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOpen(false);
          }}
        >
          <label htmlFor="recipient-search">
            <Text>{"Recipient"}</Text>
          </label>
          <input type="hidden" name="recipient" value={recipient} />
          <input
            id="recipient-search"
            type="search"
            autoComplete="off"
            placeholder={translate("Search by name or email")}
            value={search}
            onChange={(e) => {
              setRecipient("");
              setSearch(e.target.value);
            }}
            onFocus={() => setOpen(true)}
            onClick={() => setOpen(true)}
            disabled={Boolean(state.message)}
          />
          {open && (
            <ul className="recipient-picker">
              {matches.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    className={p.id === recipient ? "selected" : ""}
                    aria-pressed={p.id === recipient}
                    onClick={() => {
                      setRecipient(p.id);
                      setSearch(p.name);
                      setOpen(false);
                    }}
                    disabled={Boolean(state.message)}
                  >
                    {p.name}
                  </button>
                </li>
              ))}
            </ul>
          )}
          {open && !matches.length && (
            <small>
              <Text>{"No accounts match your search."}</Text>
            </small>
          )}
        </div>
      )}
      <label>
        <Text>{"Title"}</Text>
        <select
          name="template"
          required
          value={titleChoice}
          disabled={pending || Boolean(state.message)}
          onChange={(event) => {
            const choice = event.target.value;
            setTitleChoice(choice);
            setBody(notificationTemplate(choice)?.body ?? "");
          }}
        >
          <option value="" disabled>{translate("Choose a title")}</option>
          {templateGroups.map(({ label, templates }) => (
            <optgroup key={label} label={translate(label)}>
              {templates.map(({ id, title }) => (
                <option key={id} value={id}>{title}</option>
              ))}
            </optgroup>
          ))}
          <option value="custom">{translate("Custom message")}</option>
        </select>
      </label>
      {titleChoice === "custom" && (
        <label>
          <Text>{"Custom title"}</Text>
          <input
            name="title"
            required
            minLength={3}
            maxLength={120}
            value={customTitle}
            onChange={(event) => setCustomTitle(event.target.value)}
            disabled={pending || Boolean(state.message)}
          />
        </label>
      )}
      <label>
        <Text>{"Message"}</Text>
        <textarea
          name="body"
          required
          minLength={5}
          maxLength={2000}
          rows={5}
          value={body}
          onChange={(event) => setBody(event.target.value)}
          aria-describedby={needsDetails ? "notification-template-hint" : undefined}
          disabled={pending || Boolean(state.message)}
        />
      </label>
      {needsDetails && (
        <small id="notification-template-hint"><Text>{"Replace the bracketed details before publishing."}</Text></small>
      )}
      <label className="checkbox-field">
        <input
          type="checkbox"
          name="email"
          defaultChecked
          aria-describedby="notification-email-hint"
          disabled={Boolean(state.message)}
        />
        <Text>{"Also notify by email"}</Text>
      </label>
      <small id="notification-email-hint">
        <Text>{"Email alerts go to current recipients with confirmed addresses. Recipients sign in to read the message."}</Text>
      </small>
      <label className="checkbox-field">
        <input type="checkbox" required disabled={Boolean(state.message)} />
        <Text>{"I have reviewed this message and its audience. Publish it to these accounts."}</Text>
      </label>
      {state.error && (
        <p role="alert" className="notice notice-error">
          {translate(state.error)}
        </p>
      )}
      {state.message && (
        <p role="status" className="form-message">
          {translate(state.message)}
        </p>
      )}
      <Button disabled={pending || Boolean(state.message) || !titleChoice || needsDetails || (audience === "single" && !recipient)}>
        {pending ? (
          <>
            <Text>{"Publishing"}</Text>
            <LoadingDots />
          </>
        ) : (
          translate("Publish notification")
        )}
      </Button>
    </form>
  );
}
