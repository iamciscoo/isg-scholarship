"use client";
import { Text, useWorkspaceText } from "@/lib/i18n/workspace-text";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { LoadingDots } from "@/components/ui/loading-dots";
import { publishNotification } from "./actions";
import { hasTemplatePlaceholders, notificationDraft, notificationTemplate } from "./templates";
import { TemplatePicker } from "./template-picker";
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
  const locked = pending || Boolean(state.message);
  const needsDetails = Boolean(notificationTemplate(titleChoice)) && hasTemplatePlaceholders(body);
  const matches = recipients
    .filter((p) => p.name.toLowerCase().includes(search.trim().toLowerCase()))
    .slice(0, 6);
  return (
    <form action={action} className="form-stack" aria-busy={pending}>
      <input type="hidden" name="request" value={request} />
      <label>
        <Text>{"Audience"}</Text>
        <select
          name="audience"
          value={audience}
          onChange={(e) => setAudience(e.target.value)}
          disabled={locked}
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
            disabled={locked}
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
                    disabled={locked}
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
      <TemplatePicker selected={titleChoice} disabled={locked} onSelect={(choice) => {
        if (choice === titleChoice) return;
        setTitleChoice(choice);
        setBody(notificationDraft(choice));
      }} />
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
            disabled={locked}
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
          rows={9}
          value={body}
          onChange={(event) => setBody(event.target.value)}
          aria-describedby={needsDetails ? "notification-template-hint" : undefined}
          disabled={locked}
        />
      </label>
      <div className="notification-draft-footer">
        {needsDetails && (
          <small id="notification-template-hint"><Text>{"Replace the bracketed details before publishing."}</Text></small>
        )}
        <small className="notification-character-count" aria-hidden>{body.length}/2000</small>
      </div>
      <div className="notification-email-option">
        <label className="checkbox-field">
          <input
            type="checkbox"
            name="email"
            defaultChecked
            aria-describedby="notification-email-hint"
            disabled={locked}
          />
          <Text>{"Send full message by email"}</Text>
        </label>
        <small id="notification-email-hint">
          <Text>{"Recipients with confirmed addresses receive the title and full message in their email."}</Text>
        </small>
      </div>
      <label className="checkbox-field">
        <input type="checkbox" required disabled={locked} />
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
      <Button disabled={locked || !titleChoice || needsDetails || (audience === "single" && !recipient)}>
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
