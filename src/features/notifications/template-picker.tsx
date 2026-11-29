"use client";

import { FileText } from "lucide-react";
import { useId } from "react";
import { useWorkspaceText } from "@/lib/i18n/workspace-text";
import { NotificationPicker, NotificationPickerChoice } from "./notification-picker";
import { notificationTemplate, notificationTemplates, notificationTopics } from "./templates";

const groups = Object.entries(notificationTopics).flatMap(([topic, label]) => {
  const templates = notificationTemplates.filter((template) => template.topic === topic);
  return templates.length ? [{ topic, label, templates }] : [];
});

export function TemplatePicker({ selected, disabled, onSelect }: {
  selected: string;
  disabled: boolean;
  onSelect: (choice: string) => void;
}) {
  const t = useWorkspaceText();
  const id = useId();
  const custom = t("Custom message");
  const value = selected === "custom" ? custom : notificationTemplate(selected)?.title || t("Choose a template");

  return (
    <>
      <input type="hidden" name="template" value={selected} />
      <NotificationPicker
        label={t("Message template")}
        value={value}
        icon={<FileText size={18} aria-hidden />}
        searchLabel={t("Search templates")}
        disabled={disabled}
        onSelect={onSelect}
      >
        {(search, choose) => {
          const term = search.toLowerCase();
          const showCustom = custom.toLowerCase().includes(term);
          const matches = groups.flatMap(({ topic, label, templates }) => {
            const category = t(label);
            const choices = templates.filter(({ title }) => `${title} ${category}`.toLowerCase().includes(term));
            return choices.length ? [{ topic, category, choices }] : [];
          });
          return (
            <>
              {matches.map(({ topic, category, choices }) => (
                <div className="notification-picker-group" key={topic} role="group" aria-labelledby={`${id}-${topic}`}>
                  <p id={`${id}-${topic}`}>{category}</p>
                  {choices.map(({ id, title }) => (
                    <NotificationPickerChoice key={id} selected={id === selected} onSelect={() => choose(id)}>
                      {title}
                    </NotificationPickerChoice>
                  ))}
                </div>
              ))}
              {showCustom && (
                <NotificationPickerChoice selected={selected === "custom"} onSelect={() => choose("custom")}>
                  {custom}
                </NotificationPickerChoice>
              )}
              {!matches.length && !showCustom && <p className="notification-picker-empty">{t("No templates match your search.")}</p>}
            </>
          );
        }}
      </NotificationPicker>
    </>
  );
}
