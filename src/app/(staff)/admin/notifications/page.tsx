import { Text } from "@/lib/i18n/workspace-text";
import { getWorkspaceText } from "@/lib/i18n/server";
import { randomUUID } from "node:crypto";
import Link from "next/link";
import { requireStaff } from "@/lib/auth/session";
import { Workspace } from "@/components/layout/workspace";
import { NotificationComposer } from "@/features/notifications/composer";
import { Button } from "@/components/ui/button";
export default async function Notifications({
  searchParams,
}: {
  searchParams: Promise<{ new?: string; q?: string; page?: string }>;
}) {
  const [query, { db, user, role }, t] = await Promise.all([searchParams, requireStaff(true), getWorkspaceText()]);
  const composerKey = query.new || "initial";
  const search = (query.q || "").trim();
  const page = Math.min(10000, Math.max(1, Number.parseInt(query.page || "1", 10) || 1));
  const size = 6;
  const first = (page - 1) * size;
  const read = db
    .from("account_notifications")
    .select("id,title,body,recipient_id,created_at", { count: "exact" })
    .order("created_at", { ascending: false })
    .order("id")
    .range(first, first + size - 1);
  const [people, messages] = await Promise.all([
    db.rpc("notification_recipients"),
    search ? read.ilike("title", `%${search}%`) : read,
  ]);
  const totalPages = Math.max(1, Math.ceil((messages.count || 0) / size));
  const pageLink = (number: number) =>
    `/admin/notifications?${new URLSearchParams({ ...(search ? { q: search } : {}), page: String(number) })}`;
  if (people.error || messages.error) throw new Error("Notification workspace unavailable");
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
      <p>
        <Text>
          {
            "Publish account updates to one person or to all active accounts. Every publication is recorded in the activity log."
          }
        </Text>
      </p>
      <div className="notification-admin-grid">
        <section className="workspace-panel">
          <h2>
            <Text>{"New notification"}</Text>
          </h2>
          <NotificationComposer recipients={recipients} key={composerKey} requestId={randomUUID()} />
        </section>
        <section className="workspace-panel">
          <h2>
            <Text>{"Recently published"}</Text>
          </h2>
          <form className="filter-bar" action="/admin/notifications" method="get">
            <label className="field">
              <Text>{"Search messages"}</Text>
              <input type="search" name="q" defaultValue={search} />
            </label>
            <Button size="sm">
              <Text>{"Apply filter"}</Text>
            </Button>
          </form>
          {!messages.data.length ? (
            <p>
              <Text>
                {search ? "No notifications match your search." : "No account notifications have been published."}
              </Text>
            </p>
          ) : (
            <ul className="notification-history">
              {messages.data.map((n) => (
                <li key={n.id}>
                  <h3>{n.title}</h3>
                  <p>{n.body}</p>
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
          <Link href={"/admin/notifications?new=" + randomUUID()} className="text-link">
            <Text>{"Start a new message"}</Text>
          </Link>
        </section>
      </div>
    </Workspace>
  );
}
