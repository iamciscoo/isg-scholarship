"use client";

import { FileText } from "lucide-react";
import { useId } from "react";
import { useWorkspaceText } from "@/lib/i18n/workspace-text";
import { NotificationPicker, NotificationPickerChoice } from "./notification-picker";
import {
  groupTitle,
  notificationTopics,
  type NotificationGroupTitles,
  type NotificationTemplate,
} from "./templates";

export function TemplatePicker({ templates, selected, disabled, groups, onSelect }: {
  templates: readonly NotificationTemplate[];
  selected: string;
  disabled: boolean;
  groups: NotificationGroupTitles;
  onSelect: (choice: string) => void;
}) {
  const t = useWorkspaceText();
  const id = useId();
  const custom = t("Custom message");
  const value = selected === "custom" ? custom : templates.find(({ id }) => id === selected)?.title || t("Choose a template");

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
          const matches = Object.entries(notificationTopics).flatMap(([topic, label]) => {
            const category = t(groupTitle(groups, topic as keyof typeof notificationTopics));
            const choices = templates.filter((template) => template.topic === topic &&
              `${template.title} ${category}`.toLowerCase().includes(term));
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
