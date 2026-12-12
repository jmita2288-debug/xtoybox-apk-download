import core from "./translations-core.json";
import legal from "./translations-legal.json";
export type Locale = "pt-BR" | "en" | "es";
export const LOCALES: Locale[] = ["pt-BR", "en", "es"];
export const PAGE_PATHS = ["/", "/downloads", "/xtoytouch", "/seguranca-download", "/privacidade", "/termos"] as const;
const dictionary: Record<string, string[]> = { ...core, ...legal };
const key = "xtoybox-language";
export function getLocale(path = typeof window === "undefined" ? "/" : window.location.pathname): Locale {
  return /^\/en(?:\/|$)/.test(path) ? "en" : /^\/es(?:\/|$)/.test(path) ? "es" : "pt-BR";
}
export function pagePath(path: string) {
  return path.replace(/^\/(?:en|es)(?=\/|$)/, "").replace(/\/$/, "") || "/";
}
export function localPath(href: string, locale = getLocale()): string {
  const match = href.match(/^([^?#]*)(.*)$/);
  if (!match || !match[1].startsWith("/") || match[1].startsWith("//")) return href;
  const path = pagePath(match[1]);
  if (!(PAGE_PATHS as readonly string[]).includes(path)) return href;
  return (locale === "pt-BR" ? path : "/" + locale + path) + match[2];
}
export function hasTranslation(text: string) {
  return getLocale() === "pt-BR" || Object.hasOwn(dictionary, text);
}
export function t(text: string, values: Record<string, string | number> = {}, locale = getLocale()): string {
  const entry = Object.hasOwn(dictionary, text) ? dictionary[text] : undefined;
  const value = locale === "pt-BR" ? text : entry?.[locale === "en" ? 0 : 1] ?? text;
  return value.replace(/\{(\w+)\}/g, (match, name: string) => Object.hasOwn(values, name) ? String(values[name]) : match);
}
export function saveLocale(locale: Locale) {
  try { window.localStorage.setItem(key, locale); } catch { /* storage unavailable */ }
  try { document.cookie = `${key}=${locale}; Path=/; Max-Age=31536000; SameSite=Lax${window.location.protocol === "https:" ? "; Secure" : ""}`; } catch { /* cookies unavailable */ }
}
export function preferredLocale(): Locale {
  try {
    const value = window.localStorage.getItem(key);
    if (LOCALES.includes(value as Locale)) return value as Locale;
  } catch { /* storage unavailable */ }
  for (const language of navigator.languages || [navigator.language]) {
    const short = language.toLowerCase().split("-")[0];
    if (short === "pt") return "pt-BR";
    if (short === "en" || short === "es") return short;
  }
  return "pt-BR";
}
