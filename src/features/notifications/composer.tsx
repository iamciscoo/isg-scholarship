"use client";
import { Text, useWorkspaceText } from "@/lib/i18n/workspace-text";

import { useActionState, useEffect, useId, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { LoadingDots } from "@/components/ui/loading-dots";
import { publishNotification } from "./actions";
import { availableNotificationTemplates, groupTitle, hasTemplatePlaceholders, notificationTopics, type NotificationGroupTitles, type NotificationTopic, type SavedNotificationTemplate } from "./templates";
import { saveNotificationTemplate } from "./template-actions";
import { MessageTextarea } from "./message-textarea";
import { TemplatePicker } from "./template-picker";
import { RecipientPicker } from "./recipient-picker";
export function NotificationComposer({
  recipients,
  saved,
  groups,
  requestId,
  initialRecipient,
}: {
  recipients: { id: string; name: string }[];
  saved: SavedNotificationTemplate[];
  groups: NotificationGroupTitles;
  requestId: string;
  initialRecipient?: string;
}) {
  const translate = useWorkspaceText();
  const topicId = useId();
  const [state, action, pending] = useActionState(publishNotification, {});
  const [request] = useState(requestId);
  const [audience, setAudience] = useState("single");
  const [recipient, setRecipient] = useState(initialRecipient ?? "");
  const [titleChoice, setTitleChoice] = useState("");
  const [customTitle, setCustomTitle] = useState("");
  const [topic, setTopic] = useState<NotificationTopic>("other");
  const [body, setBody] = useState("");
  const [saving, startSave] = useTransition();
  const [resetKey, setResetKey] = useState(0);
  const [saveState, setSaveState] = useState<{ error?: string; message?: string }>({});
  const templates = availableNotificationTemplates(saved);
  const selected = templates.find(({ id }) => id === titleChoice);
  const custom = titleChoice === "custom";
  const locked = pending || saving || Boolean(state.message);
  const needsDetails = Boolean(selected) && hasTemplatePlaceholders(body);
  const canSave =
    body.trim().length >= 5 &&
    (custom
      ? customTitle.trim().length >= 3
      : body !== selected?.body || topic !== selected?.topic);

  // A published message clears the draft, so the next one starts from an empty form.
  useEffect(() => {
    if (!state.message) return;
    setAudience("single");
    setRecipient("");
    setTitleChoice("");
    setCustomTitle("");
    setTopic("other");
    setBody("");
    setSaveState({});
    setResetKey((key) => key + 1);
  }, [state.message]);

  function saveTemplate() {
    startSave(async () => {
      setSaveState({});
      try {
        const result = await saveNotificationTemplate({ id: titleChoice, title: customTitle, topic, body });
        if (result.error) setSaveState({ error: result.error });
        if (result.id) {
          setTitleChoice(result.id);
          setBody(body.trim());
          setSaveState({ message: "Template saved." });
        }
      } catch {
        setSaveState({ error: "The template could not be saved. Please try again." });
      }
    });
  }
  return (
    <form key={resetKey} action={action} className="form-stack" aria-busy={pending || saving}>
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
        <RecipientPicker recipients={recipients} selected={recipient} onSelect={setRecipient} disabled={locked} />
      )}
      <TemplatePicker templates={templates} selected={titleChoice} groups={groups} disabled={locked} onSelect={(choice) => {
        if (choice === titleChoice) return;
        setTitleChoice(choice);
        setSaveState({});
        const picked = templates.find(({ id }) => id === choice);
        if (picked) {
          setBody(picked.body);
          setTopic(picked.topic);
        }
      }} />
      {custom && (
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
        <MessageTextarea
          name="body"
          required
          minLength={5}
          maxLength={2000}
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
      {(selected || custom) && (
        <div className="notification-template-save">
          <div className="field">
            <label htmlFor={topicId}><Text>{"Group"}</Text></label>
            <select
              id={topicId}
              value={topic}
              onChange={(event) => setTopic(event.target.value as NotificationTopic)}
              disabled={locked}
            >
              {Object.entries(notificationTopics).map(([value]) => (
                <option value={value} key={value}>
                  {translate(groupTitle(groups, value as NotificationTopic))}
                </option>
              ))}
            </select>
            <p className="field-help">
              <Text>{"Change the group to move this template."}</Text>
            </p>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={saveTemplate} disabled={locked || !canSave}>
            {translate(saving ? "Saving" : custom ? "Save as new template" : "Save template changes")}
          </Button>
          {canSave && <p className="field-help"><Text>Saved templates are shared by admins. Remove applicant-specific details before saving.</Text></p>}
          {saveState.error && <p role="alert" className="field-error">{translate(saveState.error)}</p>}
          {saveState.message && <p role="status" className="form-message">{translate(saveState.message)}</p>}
        </div>
      )}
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
