"use client";
import { createContext, use, useContext } from "react";
import type { Locale } from "./config";
import type { Messages } from "./messages";
const Context = createContext<{ locale: Locale; m: Messages } | null>(null);
// Ship each public dictionary in a reusable static chunk instead of every page's RSC payload.
const bundles: Partial<Record<Locale, Promise<Messages>>> = {};
export function SiteLocaleProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  const bundle = (bundles[locale] ??= import(`./locales/${locale}.json`).then((module) => module.default));
  return (
    <LocaleProvider locale={locale} messages={use(bundle)}>
      {children}
    </LocaleProvider>
  );
}
export function LocaleProvider({
  locale,
  messages,
  children,
}: {
  locale: Locale;
  messages: Messages;
  children: React.ReactNode;
}) {
  return <Context.Provider value={{ locale, m: messages }}>{children}</Context.Provider>;
}
export function useLocale() {
  const context = useContext(Context);
  if (!context) throw new Error("LocaleProvider is missing.");
  return context;
}
