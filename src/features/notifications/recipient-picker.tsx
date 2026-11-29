"use client";

import { UserRound } from "lucide-react";
import { useWorkspaceText } from "@/lib/i18n/workspace-text";
import { NotificationPicker, NotificationPickerChoice } from "./notification-picker";

type Recipient = { id: string; name: string };

function searchable(value: string) {
  return value.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
}

function RecipientName({ value }: { value: string }) {
  // The recipient directory returns a name and email separated by a middle dot.
  const separator = value.lastIndexOf(" · ");
  const email = separator >= 0 ? value.slice(separator + 3) : "";
  if (!/^[^@\s]+@[^@\s]+$/.test(email)) return <bdi>{value}</bdi>;
  return (
    <>
      <bdi className="notification-recipient-name">{value.slice(0, separator)}</bdi>
      <bdi className="notification-recipient-email" dir="ltr">{email}</bdi>
    </>
  );
}

export function RecipientPicker({ recipients, selected, disabled, onSelect }: {
  recipients: Recipient[];
  selected: string;
  disabled: boolean;
  onSelect: (id: string) => void;
}) {
  const t = useWorkspaceText();
  const recipient = recipients.find(({ id }) => id === selected);
  return (
    <>
      <input type="hidden" name="recipient" value={selected} />
      <NotificationPicker
        label={t("Recipient")}
        value={recipient ? <RecipientName value={recipient.name} /> : t("Choose a recipient")}
        icon={<UserRound size={18} aria-hidden />}
        searchLabel={t("Search by name or email")}
        disabled={disabled}
        onSelect={onSelect}
      >
        {(search, choose) => {
          const term = searchable(search);
          const matches = term ? recipients.filter(({ name }) => searchable(name).includes(term)) : recipients;
          return matches.length ? matches.map(({ id, name }) => (
            <NotificationPickerChoice key={id} selected={id === selected} onSelect={() => choose(id)}>
              <RecipientName value={name} />
            </NotificationPickerChoice>
          )) : <p className="notification-picker-empty">{t("No accounts match your search.")}</p>;
        }}
      </NotificationPicker>
    </>
  );
}
