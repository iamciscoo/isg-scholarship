import "server-only";
import { createClient } from "@supabase/supabase-js";

// Only for published, identical-for-everyone reads. This client never receives request cookies.
export function publicReadClient(tag: "homepage-image" | "published-programmes") {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      accessToken: async () => null,
      global: {
        fetch: (url, init) =>
          fetch(url, { ...init, cache: "force-cache", next: { revalidate: 300, tags: [tag] } }),
      },
    },
  );
}
