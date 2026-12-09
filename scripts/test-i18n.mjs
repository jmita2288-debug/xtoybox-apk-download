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
const adTokens = ["12436930", "12436491", "ca-pub-8914477805399628", "https://bicea.org/14/90943b4c7a6771f78b98c8c1a6f495f7"];
const count = (text, token) => text.split(token).length - 1;
const headlines = {
  "pt-BR": ["Seu Xbox em mais telas.", "XTOYBOX", "XtoyTouch", "Segurança do download", "Política de Privacidade", "Termos de Uso"],
  en: ["Your Xbox on more screens.", "XTOYBOX", "XtoyTouch", "Download security", "Privacy Policy", "Terms of Use"],
  es: ["Tu Xbox en más pantallas.", "XTOYBOX", "XtoyTouch", "Seguridad de la descarga", "Política de Privacidad", "Términos de uso"],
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
    assert.ok(!/href="\/(?:en|es)\/(?:api|downloads\/XTOYBOX|xtoytouch\/XtoyTouch)/.test(html), localized + " original download endpoints");
    if (route === "/xtoytouch") assert.ok(html.includes('href="/xtoytouch/XtoyTouch.user.js"'), localized + " userscript");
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
assert.equal(count(sitemap, "<url>"), LOCALES.length * PAGE_PATHS.length, "18 sitemap entries");
assert.ok(sitemap.includes('xmlns:xhtml="http://www.w3.org/1999/xhtml"'), "xhtml namespace");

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
new Function("require", "module", "exports", "window", "navigator", code.outputText)(createRequire(filename), module, module.exports, browser, navigator);
const i18n = module.exports;
for (const route of PAGE_PATHS) {
  for (const locale of LOCALES) {
    const localized = i18n.localPath(route + "?from=test#conteudo", locale);
    assert.equal(localized, localePath(route, locale) + "?from=test#conteudo");
    assert.equal(i18n.pagePath(localized.split("?")[0]), route);
    assert.equal(i18n.getLocale(localized.split("?")[0]), locale);
  }
}
for (const href of ["/api/download", "/api/download-ios", "/downloads/XTOYBOX-v2.1.0.apk", "/xtoytouch/XtoyTouch.user.js", "https://discord.gg/example", "#download", "mailto:support@example.com"]) {
  for (const locale of LOCALES) assert.equal(i18n.localPath(href, locale), href);
}
assert.equal(i18n.preferredLocale(), "es");
i18n.saveLocale("en");
assert.equal(i18n.preferredLocale(), "en");
assert.equal(i18n.getLocale("/"), "pt-BR", "URL is authoritative; no automatic redirect");
assert.equal(i18n.t("Baixar APK", {}, "en"), "Download APK");
assert.equal(i18n.t("Baixar APK", {}, "es"), "Descargar APK");
assert.equal(i18n.t("Versão {version}", { version: "2.1.0" }, "es"), "Versión 2.1.0");
assert.equal(i18n.t("untranslated note", {}, "es"), "untranslated note");
console.log("i18n tests passed: 18 static pages, canonical, hreflang, sitemap, ads, downloads, localized paths and language preferences.");
