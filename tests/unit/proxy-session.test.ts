import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { proxy } from "@/proxy";

const createServerClient = vi.hoisted(() => vi.fn());
vi.mock("@supabase/ssr", () => ({ createServerClient }));
beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "public-test");
  createServerClient.mockReset();
});
afterEach(() => vi.unstubAllEnvs());

it("skips guest auth initialization but still sets a distinct CSP nonce on each response", async () => {
  const guest = () =>
    proxy(new NextRequest("https://example.test/", { headers: { cookie: "isg_locale=ar" } }));
  const first = await guest();
  const second = await guest();
  expect(createServerClient).not.toHaveBeenCalled();
  const nonce = first.headers.get("x-middleware-request-x-nonce");
  expect(nonce).toBeTruthy();
  expect(first.headers.get("content-security-policy")).toContain(`'nonce-${nonce}'`);
  expect(second.headers.get("x-middleware-request-x-nonce")).not.toBe(nonce);
});

it.each(["sb-example-auth-token", "sb-example-auth-token.0", "sb-example-auth-token-code-verifier"])(
  "keeps the refresh path for %s and makes cookie writes private on a public page",
  async (name) => {
    const getClaims = vi.fn();
    createServerClient.mockImplementation((_url, _key, options) => {
      getClaims.mockImplementation(() =>
        options.cookies.setAll([{ name, value: "refreshed", options: { httpOnly: true, path: "/" } }], {
          "Cache-Control": "private, no-store",
          Pragma: "no-cache",
        }),
      );
      return { auth: { getClaims } };
    });
    const result = await proxy(
      new NextRequest("https://example.test/about", {
        headers: { cookie: `${name}=present` },
      }),
    );
    expect(getClaims).toHaveBeenCalledOnce();
    expect(result.cookies.get(name)?.value).toBe("refreshed");
    expect(result.headers.get("x-middleware-request-cookie")).toContain(`${name}=refreshed`);
    expect(result.headers.get("cache-control")).toContain("no-store");
    expect(result.headers.get("pragma")).toBe("no-cache");
  },
);
