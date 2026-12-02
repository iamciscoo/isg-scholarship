import type { Locale } from "./config";

// Only six supported locales and two formats. Dates and account data stay out of this cache.
const formats = new Map<string, Intl.DateTimeFormat>();
export function workspaceDate(locale: Locale, value: string, time = false) {
  const key = `${locale}:${time}`;
  let format = formats.get(key);
  if (!format) {
    format = new Intl.DateTimeFormat(locale, {
      dateStyle: "medium",
      ...(time ? { timeStyle: "short" } : {}),
      timeZone: "Africa/Dar_es_Salaam",
    });
    formats.set(key, format);
  }
  return format.format(new Date(value));
}
