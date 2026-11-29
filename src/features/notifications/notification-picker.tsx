"use client";

import * as Popover from "@radix-ui/react-popover";
import { Check, ChevronDown, Search } from "lucide-react";
import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

export function NotificationPicker({
  label, value, icon, searchLabel, disabled, onSelect, children,
}: {
  label: string;
  value: ReactNode;
  icon: ReactNode;
  searchLabel: string;
  disabled: boolean;
  onSelect: (choice: string) => void;
  children: (search: string, choose: (choice: string) => void) => ReactNode;
}) {
  const id = useId();
  const options = useRef<HTMLDivElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const changeOpen = (value: boolean) => {
    setOpen(value);
    if (!value) setSearch("");
  };
  const choose = (choice: string) => {
    onSelect(choice);
    changeOpen(false);
  };
  const moveFocus = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.defaultPrevented || !["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
    const choices = Array.from(event.currentTarget.querySelectorAll("button"));
    const index = choices.indexOf(document.activeElement as HTMLButtonElement);
    if (index < 0) return;
    event.preventDefault();
    if (event.key === "ArrowUp" && index === 0) {
      searchInput.current?.focus();
      return;
    }
    const next = event.key === "Home" ? 0 : event.key === "End" ? choices.length - 1
      : event.key === "ArrowUp" ? index - 1 : Math.min(index + 1, choices.length - 1);
    choices[next].focus();
  };

  return (
    <div className="field">
      <label id={`${id}-label`} htmlFor={id}>{label}</label>
      <Popover.Root open={open} onOpenChange={changeOpen}>
        <Popover.Trigger
          id={id}
          type="button"
          className="notification-picker-trigger"
          aria-labelledby={`${id}-label ${id}-value`}
          disabled={disabled}
        >
          {icon}
          <span id={`${id}-value`}>{value}</span>
          <ChevronDown size={16} aria-hidden />
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content className="notification-picker-menu" align="start" sideOffset={6}
            collisionPadding={12} aria-label={label} onKeyDown={moveFocus}>
            <div className="notification-picker-search">
              <Search size={16} aria-hidden />
              <input
                ref={searchInput}
                type="search"
                aria-label={searchLabel}
                placeholder={searchLabel}
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  if (options.current) options.current.scrollTop = 0;
                }}
                onKeyDown={(event) => {
                  if (event.key !== "ArrowDown") return;
                  event.preventDefault();
                  options.current?.querySelector("button")?.focus();
                }}
              />
            </div>
            <div ref={options} className="notification-picker-options">
              {children(search.trim(), choose)}
            </div>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    </div>
  );
}

export function NotificationPickerChoice({ selected, onSelect, children }: {
  selected: boolean;
  onSelect: () => void;
  children: ReactNode;
}) {
  return (
    <button type="button" className="notification-picker-choice" aria-pressed={selected} onClick={onSelect}>
      <span>{children}</span>
      {selected && <Check size={16} aria-hidden />}
    </button>
  );
}
