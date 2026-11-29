"use client";

import * as Popover from "@radix-ui/react-popover";
import { Check, ChevronDown, FileText, Search } from "lucide-react";
import { useId, useRef, useState } from "react";
import { useWorkspaceText } from "@/lib/i18n/workspace-text";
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
  const options = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const term = search.trim().toLowerCase();
  const custom = t("Custom message");
  const showCustom = custom.toLowerCase().includes(term);
  const matches = groups.flatMap(({ topic, label, templates }) => {
    const category = t(label);
    const choices = templates.filter(({ title }) => `${title} ${category}`.toLowerCase().includes(term));
    return choices.length ? [{ topic, category, choices }] : [];
  });
  const value = selected === "custom" ? custom : notificationTemplate(selected)?.title || t("Choose a template");
  const choose = (choice: string) => {
    onSelect(choice);
    setOpen(false);
    setSearch("");
  };
  const choiceButton = (choice: string, title: string) => (
    <button
      key={choice}
      type="button"
      className="notification-template-choice"
      aria-pressed={choice === selected}
      onClick={() => choose(choice)}
    >
      <span>{title}</span>
      {choice === selected && <Check size={16} aria-hidden />}
    </button>
  );

  return (
    <div className="field notification-template-picker">
      <label id={`${id}-label`} htmlFor={id}>{t("Message template")}</label>
      <input type="hidden" name="template" value={selected} />
      <Popover.Root open={open} onOpenChange={(value) => {
        setOpen(value);
        if (!value) setSearch("");
      }}>
        <Popover.Trigger
          id={id}
          type="button"
          className="notification-template-trigger"
          aria-labelledby={`${id}-label ${id}-value`}
          disabled={disabled}
        >
          <FileText size={18} aria-hidden />
          <span id={`${id}-value`}>{value}</span>
          <ChevronDown size={16} aria-hidden />
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content className="notification-template-menu" align="start" sideOffset={6}
            collisionPadding={12} aria-label={t("Message template")}>
            <div className="notification-template-search">
              <Search size={16} aria-hidden />
              <input
                type="search"
                aria-label={t("Search templates")}
                placeholder={t("Search templates")}
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key !== "ArrowDown") return;
                  event.preventDefault();
                  options.current?.querySelector("button")?.focus();
                }}
              />
            </div>
            <div ref={options} className="notification-template-options">
              {matches.map(({ topic, category, choices }) => (
                <div className="notification-template-group" key={topic} role="group" aria-labelledby={`${id}-${topic}`}>
                  <p id={`${id}-${topic}`}>{category}</p>
                  {choices.map(({ id, title }) => choiceButton(id, title))}
                </div>
              ))}
              {showCustom && choiceButton("custom", custom)}
              {!matches.length && !showCustom && <p className="notification-template-empty">{t("No templates match your search.")}</p>}
            </div>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    </div>
  );
}
