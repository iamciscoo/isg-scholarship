import { Text } from "@/lib/i18n/workspace-text";
import { getWorkspaceText } from "@/lib/i18n/server";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import Form from "next/form";
import Link from "next/link";
import { requireStaff } from "@/lib/auth/session";
import { Workspace } from "@/components/layout/workspace";
import { NotificationComposer } from "@/features/notifications/composer";
import { Button } from "@/components/ui/button";
import {
  categorizedNotificationTitles,
  isNotificationSource,
  isNotificationTopic,
  notificationSources,
  notificationTitles,
  notificationTopic,
} from "@/features/notifications/history-types";
import {
  groupTitle,
  notificationTopics,
  type NotificationGroupTitles,
  type SavedNotificationTemplate,
} from "@/features/notifications/templates";
import { TemplateGroupEditor } from "@/features/notifications/group-editor";

const path = "/admin/notifications";

function historyLink(params: Record<string, string>) {
  const query = new URLSearchParams(params).toString();
  return query ? `${path}?${query}` : path;
}

export default async function Notifications({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [query, { db, user, role }, t] = await Promise.all([searchParams, requireStaff(true), getWorkspaceText()]);
  const composerKey = typeof query.new === "string" ? query.new : "";
  const preset = z.uuid().safeParse(typeof query.recipient === "string" ? query.recipient : "").success
    ? (query.recipient as string)
    : undefined;
  const presetEmail = z
    .string()
    .email()
    .safeParse(typeof query.email === "string" ? query.email.trim() : "").data;
  const search = typeof query.q === "string" ? query.q.trim().slice(0, 120) : "";
  const topic = isNotificationTopic(query.type) ? query.type : "";
  const source = isNotificationSource(query.source) ? query.source : "";
  const filtered = Boolean(search || topic || source);
  const page = Math.min(10000, Math.max(1, Number.parseInt(typeof query.page === "string" ? query.page : "", 10) || 1));
  const size = 6;
  const first = (page - 1) * size;
  const [people, saved, groupRows] = await Promise.all([
    db.rpc("notification_recipients"),
    db.from("notification_message_templates").select("id,title,topic,body").order("title"),
    db.from("notification_template_groups").select("id,title"),
  ]);
  if (people.error || saved.error || groupRows.error)
    throw new Error("Notification workspace unavailable");
  const templates = (saved.data || []) as SavedNotificationTemplate[];
  const groups = Object.fromEntries(
    (groupRows.data || []).map((row) => [row.id, row.title]),
  ) as NotificationGroupTitles;
  const read = db
    .from("account_notifications")
    .select("id,title,body,recipient_id,author_id,created_at", { count: "exact" })
    .order("created_at", { ascending: false })
    .order("id")
    .range(first, first + size - 1);
  if (search) read.ilike("title", `%${search.replace(/[\\%_*]/g, "\\$&")}%`);
  if (topic === "other") {
    const categorized = new Set([...categorizedNotificationTitles, ...templates.filter((item) => item.topic !== "other").map((item) => item.title)]);
    read.not("title", "in", `(${[...categorized].map((title) => JSON.stringify(title)).join(",")})`);
  } else if (topic) {
    read.in("title", notificationTitles(topic, templates));
  }
  if (source === "staff") read.not("author_id", "is", null);
  if (source === "automatic") read.is("author_id", null);
  const messages = await read;
  const totalPages = Math.max(1, Math.ceil((messages.count || 0) / size));
  const filters: Record<string, string> = {
    ...(search ? { q: search } : {}),
    ...(topic ? { type: topic } : {}),
    ...(source ? { source } : {}),
  };
  const draft: Record<string, string> = composerKey ? { new: composerKey } : {};
  const pageLink = (number: number) => historyLink({ ...filters, ...draft, page: String(number) });
  if (messages.error) throw new Error("Notification workspace unavailable");
  const recipients = (people.data as { id: string; name: string }[]).map((person) => ({
    ...person,
    name: person.name || t("Unnamed account"),
  }));
  const recipientNames = new Map(recipients.map(({ id, name }) => [id, name]));
  return (
    <Workspace role={role} email={user.email || ""} active="notifications">
      <h1>
        <Text>{"Keep your students informed."}</Text>
      </h1>
      <div className="notification-admin-grid">
        <section className="workspace-panel">
          <h2>
            <Text>{"New notification"}</Text>
          </h2>
          <NotificationComposer
            recipients={recipients}
            saved={templates}
            groups={groups}
            key={composerKey}
            requestId={randomUUID()}
            initialRecipient={preset}
            initialEmail={presetEmail}
          />
          <TemplateGroupEditor groups={groups} />
        </section>
        <section className="workspace-panel">
          <h2>
            <Text>{"Recently published"}</Text>
          </h2>
          <Form className="filter-bar" action={path} prefetch={false} key={historyLink(filters)}>
            {composerKey && <input type="hidden" name="new" value={composerKey} />}
            <label className="field notification-title-filter">
              <Text>{"Search by title"}</Text>
              <input type="search" name="q" defaultValue={search} maxLength={120} />
            </label>
            <label className="field">
              <Text>{"Message type"}</Text>
              <select name="type" defaultValue={topic}>
                <option value="">{t("All message types")}</option>
                {Object.entries(notificationTopics).map(([value]) => (
                  <option key={value} value={value}>
                    {t(groupTitle(groups, value as keyof typeof notificationTopics))}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <Text>{"Message source"}</Text>
              <select name="source" defaultValue={source}>
                <option value="">{t("All sources")}</option>
                {Object.entries(notificationSources).map(([value, label]) => (
                  <option key={value} value={value}>{t(label)}</option>
                ))}
              </select>
            </label>
            <Button size="sm">
              <Text>{"Apply filter"}</Text>
            </Button>
            {filtered && (
              <Link href={historyLink(draft)} className="text-link">
                <Text>{"Clear filters"}</Text>
              </Link>
            )}
          </Form>
          {!messages.data.length ? (
            <p>
              <Text>
                {filtered ? "No notifications match your filters." : "No account notifications have been published."}
              </Text>
            </p>
          ) : (
            <ul className="notification-history">
              {messages.data.map((n) => (
                <li key={n.id}>
                  <h3>{n.title}</h3>
                  <p>{n.body}</p>
                  <small className="notification-history-type">
                    {t(groupTitle(groups, notificationTopic(n.title, templates)))} ·{" "}
                    {t(notificationSources[n.author_id ? "staff" : "automatic"])}
                  </small>
                  <small>
                    {n.recipient_id
                      ? recipientNames.get(n.recipient_id) || t("One account")
                      : t("All active accounts")}{" "}
                    · {new Date(n.created_at).toISOString().slice(0, 10)}
                  </small>
                </li>
              ))}
            </ul>
          )}
          {!!messages.count && (
            <div className="pagination">
              <span>
                {messages.count} <Text>{"messages · Page"}</Text> {page} <Text>{"of"}</Text> {totalPages}
              </span>
              <div className="flex gap-5">
                {page > 1 && (
                  <Link href={pageLink(page - 1)}>
                    <Text>{"Previous"}</Text>
                  </Link>
                )}
                {page < totalPages && (
                  <Link href={pageLink(page + 1)}>
                    <Text>{"Next"}</Text>
                  </Link>
                )}
              </div>
            </div>
          )}
          <Link href={historyLink({ ...filters, new: randomUUID() })} className="text-link">
            <Text>{"Start a new message"}</Text>
          </Link>
        </section>
      </div>
    </Workspace>
  );
}
