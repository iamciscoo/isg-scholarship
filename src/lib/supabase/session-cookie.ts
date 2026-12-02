// Supabase SSR uses sb- names for sessions, including chunked tokens and PKCE cookies.
export function hasSupabaseCookie(cookies: { name: string }[]) {
  return cookies.some(({ name }) => name.startsWith("sb-"));
}
