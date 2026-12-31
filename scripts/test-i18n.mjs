import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import ts from "typescript";
import { LOCALES, PAGE_PATHS, localePath, alternates, ogLocale } from "./i18n-static.mjs";

const origin = "https://xtoybox.cloud";
const dist = new URL("../dist/", import.meta.url);
const config = JSON.parse(await readFile(new URL("../vercel.json", import.meta.url), "utf8"));
const sourceHtml = await readFile(new URL("../index.html", import.meta.url), "utf8");
const sitemap = await readFile(new URL("sitemap.xml", dist), "utf8");
const monetagTags = [
  "s.dataset.zone='12436930',s.src='https://nap5k.com/tag.min.js'",
  "s.dataset.zone='12436491',s.src='https://al5sm.com/tag.min.js'",
];
const adTokens = ["ca-pub-8914477805399628", ...monetagTags];
const removedAdTokens = ["bicea.org"];
for (const token of removedAdTokens) assert.ok(!sourceHtml.includes(token), "Bicea removed: " + token);
assert.ok(sourceHtml.includes("pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"), "Google AdSense retained");
const count = (text, token) => text.split(token).length - 1;
for (const tag of monetagTags) assert.equal(count(sourceHtml, tag), 1, "Monetag tag: " + tag);
const headlines = {
  "pt-BR": ["Seu Xbox em mais telas.", "XTOYBOX", "Segurança do download", "Política de Privacidade", "Termos de Uso"],
  en: ["Your Xbox on more screens.", "XTOYBOX", "Download security", "Privacy Policy", "Terms of Use"],
  es: ["Tu Xbox en más pantallas.", "XTOYBOX", "Seguridad de la descarga", "Política de Privacidad", "Términos de uso"],
};
for (const locale of LOCALES) {
  for (const [index, route] of PAGE_PATHS.entries()) {
    const localized = localePath(route, locale);
    const html = await readFile(new URL(localized.replace(/^\//, "").replace(/\/$/, "") + (localized === "/" ? "" : "/") + "index.html", dist), "utf8");
    assert.ok(html.includes('<html lang="' + locale + '"'), localized + " lang");
    assert.equal(count(html, '<link rel="canonical"'), 1, localized + " canonical count");
    assert.ok(html.includes('rel="canonical" href="' + origin + localized + '"'), localized + " canonical");
    assert.ok(html.includes('property="og:locale" content="' + ogLocale(locale) + '"'), localized + " OG locale");
    assert.ok(html.includes(alternates(route)), localized + " alternate links");
    assert.ok(html.includes("<h1>" + headlines[locale][index] + "</h1>"), localized + " static translated heading");
    assert.ok(html.includes('class="xt-static"'), localized + " no-JS body");
    assert.equal(count(html, 'id="xt-release-data"'), 1, localized + " release snapshot");
    for (const token of adTokens) {
      assert.equal(count(html, token), count(sourceHtml, token), localized + " advertising token " + token);
    }
    for (const token of removedAdTokens) {
      assert.ok(!html.includes(token), localized + " Bicea removed " + token);
    }
    assert.ok(!/href="\/(?:en|es)\/(?:api|downloads\/XTOYBOX)/.test(html), localized + " original download endpoints");
    if (route === "/") assert.match(html, /Smart TVs?/, localized + " device compatibility");
    if (route === "/downloads") {
      const rootHtml = await readFile(new URL("downloads/index.html", dist), "utf8");
      for (const endpoint of ["/api/download", "/api/download-ios"]) {
        assert.equal(count(html, 'href="' + endpoint + '"'), count(rootHtml, 'href="' + endpoint + '"'), localized + " download links");
      }
    }
    if (locale !== "pt-BR") {
      assert.ok(config.rewrites.some(({ source, destination }) => source === localized.replace(/\/$/, "") && destination === localized.replace(/\/$/, "") + "/index.html"), localized + " rewrite");
    }
    const sitemapEntry = sitemap.match(new RegExp("<url>\\s*<loc>" + (origin + localized).replace(/[.*+?^\x24{}()|[\]\\]/g, "\\$&") + "</loc>[\\s\\S]*?</url>"))?.[0];
    assert.ok(sitemapEntry?.includes(alternates(route, true)), localized + " sitemap alternates");
  }
}
assert.equal(count(sitemap, "<url>"), LOCALES.length * PAGE_PATHS.length, "15 sitemap entries");
assert.ok(sitemap.includes('xmlns:xhtml="http://www.w3.org/1999/xhtml"'), "xhtml namespace");

// Exercise the actual deployed handler rather than simulating Vercel's matcher.
const { default: homeLocale } = await import("../home-locale-proxy.js");
const verifyEntry = (pathname, headers, expected) => {
  const response = homeLocale(new Request(origin + pathname, { headers }));
  assert.equal(response.headers.get("Location"), expected);
  if (expected) {
    assert.equal(response.status, 307);
    assert.match(response.headers.get("Cache-Control"), /no-store/);
  } else assert.equal(response.headers.get("x-middleware-next"), "1");
};
assert.deepEqual(config.proxy.matcher, ["/"]);
verifyEntry("/?utm_source=test", { "x-vercel-ip-country": "US", "accept-language": "en-US" }, "/en/?utm_source=test");
verifyEntry("/", { "x-vercel-ip-country": "JP", "accept-language": "ja" }, "/en/");
verifyEntry("/", { "x-vercel-ip-country": "BR", "accept-language": "en-US" }, null);
verifyEntry("/", { "x-vercel-ip-country": "US", "accept-language": "en-US", cookie: "other=x; xtoybox-language=pt-BR" }, null);
verifyEntry("/", { "x-vercel-ip-country": "US", "accept-language": "en-US", cookie: "xtoybox-language=es" }, "/es/");
verifyEntry("/", { "x-vercel-ip-country": "US" }, null);
verifyEntry("/", { "accept-language": "en-US,en;q=0.9" }, "/en/");
verifyEntry("/", { "accept-language": "pt-BR, en-US;q=0.8" }, null);
verifyEntry("/", { "x-vercel-ip-country": "XX", "accept-language": "en;q=0.3,pt;q=0.9" }, null);
for (const route of ["/en/", "/es/", "/downloads", "/api/download", "/robots.txt", "/ads.txt", "/sitemap.xml"]) {
  verifyEntry(route, { "x-vercel-ip-country": "US", "accept-language": "en" }, null);
}

// Run the same URL and preference helpers used by the UI, without a browser or extra dependencies.
const filename = new URL("../src/lib/i18n.ts", import.meta.url);
const code = ts.transpileModule(await readFile(filename, "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  reportDiagnostics: true,
});
assert.equal(code.diagnostics?.length ?? 0, 0, "locale helper TypeScript transpilation");
const module = { exports: {} };
const storage = new Map();
const browser = { location: { pathname: "/" }, localStorage: { getItem: (k) => storage.get(k) ?? null, setItem: (k,v) => storage.set(k,v) } };
const navigator = { languages: ["es-MX", "en-US"] };
const document = {};
browser.location.protocol = "https:";
new Function("require", "module", "exports", "window", "navigator", "document", code.outputText)(createRequire(filename), module, module.exports, browser, navigator, document);
const i18n = module.exports;
for (const route of PAGE_PATHS) {
  for (const locale of LOCALES) {
    const localized = i18n.localPath(route + "?from=test#conteudo", locale);
    assert.equal(localized, localePath(route, locale) + "?from=test#conteudo");
    assert.equal(i18n.pagePath(localized.split("?")[0]), route);
    assert.equal(i18n.getLocale(localized.split("?")[0]), locale);
  }
}
for (const href of ["/api/download", "/api/download-ios", "/downloads/XTOYBOX-v2.1.0.apk", "https://discord.gg/example", "#download", "mailto:support@example.com"]) {
  for (const locale of LOCALES) assert.equal(i18n.localPath(href, locale), href);
}
assert.equal(i18n.preferredLocale(), "es");
i18n.saveLocale("en");
assert.equal(i18n.preferredLocale(), "en");
assert.equal(document.cookie, "xtoybox-language=en; Path=/; Max-Age=31536000; SameSite=Lax; Secure");
assert.equal(i18n.getLocale("/"), "pt-BR", "Rendering locale follows the resolved URL");
assert.equal(i18n.t("Baixar APK", {}, "en"), "Download APK");
assert.equal(i18n.t("Baixar APK", {}, "es"), "Descargar APK");
assert.equal(i18n.t("Versão {version}", { version: "2.1.0" }, "es"), "Versión 2.1.0");
assert.equal(i18n.t("untranslated note", {}, "es"), "untranslated note");
console.log("i18n tests passed: 15 static pages, canonical, hreflang, sitemap, ads, downloads, localized paths and language preferences.");

await import("./test-site-notice.mjs");
