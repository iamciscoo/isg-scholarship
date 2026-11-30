"use client";

import { Text } from "@/lib/i18n/workspace-text";

/**
 * Contact opens a menu of the saved notification templates: picking one prefills
 * the WhatsApp chat, "Empty chat" opens it blank. Templates are managed on the
 * user notifications page, so there is nothing separate to keep in sync.
 */
export function WhatsAppContact({
  phone,
  templates,
}: {
  phone: string;
  templates: { id: string; title: string; body: string }[];
}) {
  // WhatsApp drops a prefilled message beyond ~2000 characters.
  const chat = (body?: string) =>
    `https://wa.me/${phone}${body ? `?text=${encodeURIComponent(body.slice(0, 1500))}` : ""}`;
  return (
    <details className="whatsapp-menu">
      <summary className="text-link">
        <Text>{"Contact on WhatsApp"}</Text>
      </summary>
      <div className="whatsapp-menu-panel">
        <p>
          <Text>{"Choose a message"}</Text>
        </p>
        <ul>
          <li>
            <a href={chat()} target="_blank" rel="noopener noreferrer">
              <Text>{"Empty chat"}</Text>
            </a>
          </li>
          {templates.map((template) => (
            <li key={template.id}>
              <a href={chat(template.body)} target="_blank" rel="noopener noreferrer">
                {template.title}
              </a>
            </li>
          ))}
        </ul>
        {!templates.length && (
          <p>
            <Text>{"Save message templates on the user notifications page to pick them here."}</Text>
          </p>
        )}
      </div>
    </details>
  );
}