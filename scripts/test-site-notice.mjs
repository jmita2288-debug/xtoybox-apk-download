import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
const componentUrl = new URL("../src/components/xt/CertificateNotice.tsx", import.meta.url);
const i18nUrl = new URL("../src/lib/i18n.ts", import.meta.url);
const live = JSON.parse(readFileSync(new URL("../src/lib/site-notice.json", import.meta.url), "utf8"));
assert.equal(typeof live.enabled, "boolean");
assert.ok(typeof live.revision === "string" && live.revision.length > 0);
for (const lang of ["pt-BR", "en", "es"]) {
  assert.ok(typeof live.locales[lang].title === "string" && live.locales[lang].title.length > 0 && live.locales[lang].title.length <= 80);
  assert.ok(typeof live.locales[lang].body === "string" && live.locales[lang].body.length > 0 && live.locales[lang].body.length <= 700);
}
const config = { enabled: true, revision: "test", locales: {
  "pt-BR": { title: "Aviso PT", body: "Primeiro\n\nSegundo\n\n**Ative aqui.**" },
  en: { title: "Notice EN", body: "First\n\nSecond\n\n**Enable here.**" },
  es: { title: "Aviso ES", body: "Primero\n\nSegundo\n\n**Activa aquí.**" },
}};
const componentRequire = createRequire(componentUrl);
const i18nRequire = createRequire(i18nUrl);
function loadModule(url, require, browser) {
  const result = ts.transpileModule(readFileSync(url, "utf8"), {
    fileName: url.pathname,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
    reportDiagnostics: true,
  });
  assert.equal(result.diagnostics?.length ?? 0, 0);
  const module = { exports: {} };
  new Function("require", "module", "exports", "window", result.outputText)(require, module, module.exports, browser);
  return module.exports;
}
function render(override = config, pathname = "/", storage = new Map()) {
  const browser = { location: { pathname }, localStorage: { getItem: key => storage.get(key) ?? null } };
  const i18n = loadModule(i18nUrl, i18nRequire, browser);
  const { CertificateNotice } = loadModule(componentUrl, name => {
    if (name === "@/lib/i18n") return i18n;
    if (name === "@/lib/site-notice.json") return override;
    if (name.endsWith(".css")) return {};
    if (name.endsWith(".svg")) return "/certificate-hanger.svg";
    return componentRequire(name);
  }, browser);
  return renderToStaticMarkup(createElement(CertificateNotice));
}
const expected = {
  "pt-BR": ["/", "/downloads", "Aviso PT", "Ative aqui."],
  en: ["/en/", "/en/downloads", "Notice EN", "Enable here."],
  es: ["/es/", "/es/downloads", "Aviso ES", "Activa aquí."],
};
for (const [locale, [home, downloads, title, bold]] of Object.entries(expected)) {
  for (const path of [home, downloads]) {
    const html = render(config, path);
    assert.ok(html.includes(title), path);
    assert.ok(html.includes(`<strong>${bold}</strong>`), path + " formatted activation");
    assert.equal((html.match(/<p>/g) ?? []).length, 3, path + " paragraphs");
    assert.ok(html.includes('aria-expanded="true"'));
  }
}
assert.equal(render({ ...config, enabled: false }), "", "off renders nothing");
const storage = new Map([[`xtoybox-corrections-${config.revision}`, "collapsed"]]);
const collapsed = render(config, "/en/", storage);
assert.ok(collapsed.includes('aria-expanded="false"'));
assert.ok(collapsed.includes("XTOYBOX notice"));
assert.ok(render({ ...config, revision: "next" }, "/en/", storage).includes('aria-expanded="true"'), "new revision opens");
const malicious = { ...config, locales: { ...config.locales, "pt-BR": { title: "<img src=x onerror=alert(1)>", body: "<script>alert(1)</script>\n\n**<b>safe text</b>**" } } };
const safe = render(malicious);
assert.ok(safe.includes("&lt;script&gt;alert(1)&lt;/script&gt;"));
assert.ok(safe.includes("<strong>&lt;b&gt;safe text&lt;/b&gt;</strong>"));
assert.ok(!safe.includes("<script>") && !safe.includes("<img src=x"));
console.log("site notice tests passed: locale, formatting, disable, saved collapse, revision reset and escaped content");
