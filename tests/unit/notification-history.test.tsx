import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";
import Notifications from "@/app/(staff)/admin/notifications/page";

const mock = vi.hoisted(() => {
  const read = Object.assign(Promise.resolve({ data: [], error: null, count: 18 }), {
    select: vi.fn().mockReturnThis(),
    order: vi.fn().mockReturnThis(),
    range: vi.fn().mockReturnThis(),
    ilike: vi.fn().mockReturnThis(),
    in: vi.fn().mockReturnThis(),
    is: vi.fn().mockReturnThis(),
    not: vi.fn().mockReturnThis(),
  });
  return { read };
});
vi.mock("@/lib/auth/session", () => ({
  requireStaff: async () => ({
    db: { from: () => mock.read, rpc: async () => ({ data: [], error: null }) },
    user: { email: "staff@example.invalid" },
    role: "admin",
  }),
}));
vi.mock("@/lib/i18n/server", () => ({ getWorkspaceText: async () => (value: string) => value }));
vi.mock("@/lib/i18n/workspace-text", () => ({ Text: ({ children }: { children: string }) => children }));
vi.mock("@/components/layout/workspace", () => ({ Workspace: ({ children }: { children: React.ReactNode }) => children }));
vi.mock("@/features/notifications/composer", () => ({ NotificationComposer: () => null }));

beforeEach(() => vi.clearAllMocks());

it("queries a filtered page and keeps its search, type and source in the next link", async () => {
  const page = await Notifications({
    searchParams: Promise.resolve({ q: "receipt", type: "payments", source: "automatic", page: "2" }),
  });
  expect(mock.read.range).toHaveBeenCalledWith(6, 11);
  expect(mock.read.ilike).toHaveBeenCalledWith("title", "%receipt%");
  expect(mock.read.in).toHaveBeenCalledWith("title", expect.arrayContaining(["Payment receipt to review"]));
  expect(mock.read.is).toHaveBeenCalledWith("author_id", null);
  expect(renderToStaticMarkup(page)).toContain("q=receipt&amp;type=payments&amp;source=automatic&amp;page=3");
});

it("can find staff-authored messages that do not have a known topic", async () => {
  await Notifications({ searchParams: Promise.resolve({ type: "other", source: "staff" }) });
  expect(mock.read.not).toHaveBeenCalledWith("title", "in", expect.stringContaining('"Consultation submitted"'));
  expect(mock.read.not).toHaveBeenCalledWith("author_id", "is", null);
});
