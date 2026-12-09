// Shared text dictionaries keep the no-JavaScript HTML and React UI in sync.
import { readFile } from "node:fs/promises";
const core = JSON.parse(await readFile(new URL("../src/lib/translations-core.json", import.meta.url), "utf8"));
const legal = JSON.parse(await readFile(new URL("../src/lib/translations-legal.json", import.meta.url), "utf8"));
const dictionary = { ...core, ...legal, "Download": ["Download", "Descarga"] };
export const LOCALES = ["pt-BR", "en", "es"];
export const PAGE_PATHS = ["/", "/downloads", "/xtoytouch", "/seguranca-download", "/privacidade", "/termos"];
const ORIGIN = "https://xtoybox.cloud";
const escapeHtml = (value) => String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const escaped = new Map(Object.entries(dictionary).map(([key, values]) => [escapeHtml(key), values]));
export function translate(text, locale) {
  return locale === "pt-BR" ? text : Object.hasOwn(dictionary, text) ? dictionary[text][locale === "en" ? 0 : 1] : text;
}
export function hasTranslation(text) {
  return Object.hasOwn(dictionary, text);
}
export function localePath(route, locale) {
  return locale === "pt-BR" ? route : "/" + locale + route;
}
export function ogLocale(locale) {
  return locale === "pt-BR" ? "pt_BR" : locale === "en" ? "en_US" : "es_ES";
}
export function alternates(route, xml = false) {
  const tag = xml ? "xhtml:link" : "link";
  return [...LOCALES, "x-default"].map((locale) => {
    const href = ORIGIN + localePath(route, locale === "x-default" ? "pt-BR" : locale);
    return '<' + tag + ' rel="alternate" hreflang="' + locale + '" href="' + href + '"' + (xml ? " />" : " />");
  }).join("\n    ");
}
function replacePrefix(text, prefix, locale) {
  return escapeHtml(translate(prefix, locale)) + text.slice(escapeHtml(prefix).length);
}
function translateStaticText(raw, locale, notes) {
  if (locale === "pt-BR" || !raw.trim()) return raw;
  const text = raw.trim();
  const index = locale === "en" ? 0 : 1;
  let translated = escaped.has(text) ? escapeHtml(escaped.get(text)[index]) : null;
  if (translated === null) {
    if (/^\((?:celular e TV Box|iPhone)\): versão /.test(text)) {
      const prefix = text.startsWith("(iPhone)") ? "(iPhone): versão" : "(celular e TV Box): versão";
      translated = replacePrefix(text, prefix, locale).replace("publicada em", escapeHtml(translate("publicada em", locale)));
    } else if (text.startsWith("O que mudou na ")) {
      translated = replacePrefix(text, "O que mudou na", locale);
    } else if (text.startsWith("Arquivo IPA para instalação fora da App Store")) {
      translated = replacePrefix(text, "Arquivo IPA para instalação fora da App Store", locale)
        .replace("atualizado em", escapeHtml(translate("Atualizado em", locale).toLowerCase()));
    } else if (/^Versão \d+(?:\.\d+){1,3} · Licença MIT$/.test(text)) {
      translated = text.replace("Versão", escapeHtml(translate("Versão", locale))).replace("Licença MIT", escapeHtml(translate("Licença MIT", locale)));
    } else if (text === ": avisos de versões e dúvidas.") {
      translated = ": " + escapeHtml(translate("avisos de versões e dúvidas.", locale));
    } else if (text.startsWith("Esta política vale para o app XTOYBOX") && text.endsWith("Dúvidas:")) {
      const policy = text.slice(0, -" Dúvidas:".length);
      translated = escapeHtml(escaped.get(policy)?.[index] ?? policy) + " " + escapeHtml(translate("Dúvidas:", locale));
    } else if (notes.has(text) ||
      /^(?:XTOYBOX|XtoyTouch|Android|iOS|Android \(APK\)|iPhone \(iOS\)|Remote Play|Discord|GitHub Release|SHA-256|Download|[^\s@]+@[^\s@]+|XTOYBOX-v[\d.]+\.apk|v?[\d./]+(?:\s*—)?|[·.:—\s]+)$/.test(text)) {
      translated = text;
    } else {
      throw new Error("Missing static translation (" + locale + "): " + text.slice(0, 180));
    }
  }
  return raw.replace(text, () => translated);
}
export function localizeStaticShell(html, route, locale, data) {
  const notes = new Set((data.android?.releaseNotes ?? []).map(escapeHtml));
  let result = html;
  if (locale !== "pt-BR") {
    result = result.replace(/>([^<]+)(?=<)/g, (_, raw) => ">" + translateStaticText(raw, locale, notes));
    result = result.replace(/href="([^"]+)"/g, (match, href) =>
      PAGE_PATHS.includes(href) ? 'href="' + localePath(href, locale) + '"' : match);
    result = result.replace('aria-label="Principal"', 'aria-label="' + escapeHtml(translate("Principal", locale)) + '"');
  }
  const languageNav = '<nav aria-label="' + escapeHtml(translate("Idioma", locale)) + '"><ul>' +
    LOCALES.map((language) => '<li><a hreflang="' + language + '" lang="' + language + '" href="' +
      localePath(route, language) + '"' + (language === locale ? ' aria-current="page"' : '') + '>' +
      ({ "pt-BR": "Português", en: "English", es: "Español" })[language] + '</a></li>').join("") + '</ul></nav>';
  return result.replace("</header>", languageNav + "</header>");
}
export function localizeStructuredData(json, locale) {
  if (!json || locale === "pt-BR") return json;
  return { ...json, "@graph": json["@graph"].map((item) => {
    const result = { ...item, inLanguage: locale };
    for (const property of ["name", "description", "operatingSystem"]) {
      if (typeof result[property] === "string") result[property] = translate(result[property], locale);
    }
    if (typeof result.url === "string" && result.url.startsWith(ORIGIN)) {
      result.url = ORIGIN + localePath(result.url.slice(ORIGIN.length), locale);
    }
    return result;
  }) };
}
export function expandSitemap(xml) {
  const routes = new Set();
  const result = xml.replace(/<url>[\s\S]*?<\/url>/g, (entry) => {
    const url = entry.match(/<loc>([^<]+)<\/loc>/)?.[1];
    const route = url?.slice(ORIGIN.length);
    if (!PAGE_PATHS.includes(route) || routes.has(route)) throw new Error("Unexpected sitemap route: " + url);
    routes.add(route);
    return LOCALES.map((locale) => entry
      .replace("<loc>" + url + "</loc>", "<loc>" + ORIGIN + localePath(route, locale) + "</loc>")
      .replace("</url>", "  " + alternates(route, true) + "\n  </url>")).join("\n  ");
  }).replace('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">');
  if (routes.size !== PAGE_PATHS.length) throw new Error("Missing routes in sitemap");
  return result;
}
