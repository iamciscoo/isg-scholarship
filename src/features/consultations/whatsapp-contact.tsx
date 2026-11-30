"use client";

import * as Popover from "@radix-ui/react-popover";
import { ChevronDown, Search } from "lucide-react";
import { useState } from "react";
import { useWorkspaceText } from "@/lib/i18n/workspace-text";
import {
  groupTitle,
  notificationTemplates,
  notificationTopics,
  type NotificationGroupTitles,
  type SavedNotificationTemplate,
} from "@/features/notifications/templates";

/**
 * Offers the same template list the notification composer does — the built-in
 * library plus anything an admin saved — and opens WhatsApp with the chosen
 * message prefilled. "Empty chat" opens it blank.
 */
export function WhatsAppContact({
  phone,
  saved,
  groups = {},
}: {
  phone: string;
  saved: SavedNotificationTemplate[];
  groups?: NotificationGroupTitles;
}) {
  const t = useWorkspaceText();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  // A saved template of the same title replaces the factory wording.
  const templates = new Map(
    [...notificationTemplates, ...saved].map((template) => [template.title.toLowerCase(), template]),
  );
  const term = search.trim().toLowerCase();
  const sections = Object.entries(notificationTopics).flatMap(([topic]) => {
    const label = t(groupTitle(groups, topic as keyof typeof notificationTopics));
    const choices = [...templates.values()].filter(
      (template) =>
        template.topic === topic && `${template.title} ${label}`.toLowerCase().includes(term),
    );
    return choices.length ? [{ topic, label, choices }] : [];
  });
  // WhatsApp drops a prefilled message beyond ~2000 characters.
  const chat = (body?: string) =>
    `https://wa.me/${phone}${body ? `?text=${encodeURIComponent(body.slice(0, 1500))}` : ""}`;
  const close = () => {
    setOpen(false);
    setSearch("");
  };
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger type="button" className="whatsapp-trigger">
        {t("Contact on WhatsApp")}
        <ChevronDown size={16} aria-hidden />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          className="notification-picker-menu"
          align="start"
          sideOffset={6}
          collisionPadding={12}
        >
          <div className="notification-picker-search">
            <Search size={16} aria-hidden />
            <input
              type="search"
              aria-label={t("Search templates")}
              placeholder={t("Search templates")}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <div className="notification-picker-options">
            <a
              className="notification-picker-choice"
              href={chat()}
              target="_blank"
              rel="noopener noreferrer"
              onClick={close}
            >
              <span>{t("Empty chat")}</span>
            </a>
            {sections.map(({ topic, label, choices }) => (
              <div className="notification-picker-group" key={topic}>
                <p>{label}</p>
                {choices.map((template) => (
                  <a
                    className="notification-picker-choice"
                    key={template.id}
                    href={chat(template.body)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={close}
                  >
                    <span>{template.title}</span>
                  </a>
                ))}
              </div>
            ))}
            {!sections.length && (
              <p className="notification-picker-empty">{t("No templates match your search.")}</p>
            )}
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}