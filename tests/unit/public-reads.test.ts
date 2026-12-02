import { afterEach, expect, it, vi } from "vitest";
import { getPublishedProgrammes } from "@/server/repositories/programmes";
import { getHomepageImage } from "@/server/repositories/marketing-images";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it("uses only the public key for shared reads and keeps paginated catalogue requests distinct", async () => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "public-test");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "service-test");
  const rows = Array.from({ length: 500 }, (_, id) => ({ id }));
  const request = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input));
    const headers = new Headers(init?.headers);
    expect(headers.get("apikey")).toBe("public-test");
    expect(headers.get("authorization")).toBe("Bearer public-test");
    expect(headers.has("cookie")).toBe(false);
    const programmes = url.pathname.endsWith("/study_promotions");
    expect(init).toMatchObject({
      cache: "force-cache",
      next: { revalidate: 300, tags: [programmes ? "published-programmes" : "homepage-image"] },
    });
    if (!programmes) return Response.json([{ hero_image: "/images/study-1.webp" }]);
    expect(url.searchParams.get("published")).toBe("eq.true");
    expect(url.searchParams.get("order")).toBe("title.asc,id.asc");
    return Response.json(url.searchParams.get("offset") === "0" ? rows : [{ id: 500 }]);
  });
  vi.stubGlobal("fetch", request);
  expect(await getHomepageImage()).toBe("/images/study-1.webp");
  expect(await getPublishedProgrammes()).toHaveLength(501);
  expect(request).toHaveBeenCalledTimes(3);
});
