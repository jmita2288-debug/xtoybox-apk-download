// Gera o HTML de entrada de cada página pública a partir do dist/index.html criado pelo Vite.
//
// Todas as rotas usam o mesmo app React, montado em <div id="root">. Este passo, executado depois do
// `vite build`, faz três coisas em cada HTML:
//
// 1. Metatags da rota: título, descrição, canonical, Open Graph e Twitter. Os títulos e descrições abaixo
//    são os mesmos definidos em tempo de execução por usePageMetadata (src/routes/downloads-page.tsx e
//    src/routes/legal-pages.tsx) e por src/routes/xtoytouch.tsx. Ao alterar um deles, altere o outro.
// 2. Conteúdo em HTML puro dentro de #root: a mesma informação da página (versões, links oficiais de
//    download, textos principais) para navegadores e robôs que não executam JavaScript. O index.html
//    marca <html class="xt-js"> antes de o corpo ser lido, e esse bloco fica oculto quando o JavaScript
//    está ativo; o React substitui o conteúdo de #root ao montar. O layout visto pelos usuários não muda.
// 3. Dados da versão publicada (public/latest.json e public/latest-ios.json, gravados pelo XTOYBOX
//    Dashboard): JSON-LD da home e de /downloads, um <script type="application/json" id="xt-release-data">
//    lido por src/lib/releaseSnapshot.ts e o <lastmod> do sitemap das páginas que mostram a versão.
//
// Scripts (inclusive AdSense e Ad Manager), CSS e os botões de download não são alterados. Erros no
// modelo HTML interrompem o build; manifestos ausentes ou inválidos apenas omitem os dados daquela
// plataforma, para que uma publicação com problema em uma plataforma não bloqueie o site.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { LOCALES, translate, hasTranslation, localePath, ogLocale, alternates, localizeStaticShell, localizeStructuredData, expandSitemap } from "./i18n-static.mjs";

const SITE_ORIGIN = "https://xtoybox.cloud";
const RELEASE_PAGE = "https://github.com/jmita2288-debug/xtoybox-apk-download/releases/tag/xtoybox-latest";
const RELEASE_DOWNLOAD_BASE = "https://github.com/jmita2288-debug/xtoybox-apk-download/releases/download/xtoybox-latest";
const DISCORD_URL = "https://discord.gg/abh27Dwktt";
const SUPPORT_EMAIL = "Alexadre069@proton.me";
const LOGO_URL = `${SITE_ORIGIN}/apple-touch-icon.png`;
const XTOYTOUCH_INSTALL_URL = "/xtoytouch/XtoyTouch.user.js";
// Mesmos destinos dos botões: o GitHub conta o download no asset (.apk ou .ipa) da Release.
const ANDROID_DOWNLOAD_URL = "/api/download";
const IOS_DOWNLOAD_URL = "/api/download-ios";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const distDir = path.join(root, "dist");

const HOME_TITLE = "XTOYBOX — Site oficial e download para Android e iOS";
const HOME_DESCRIPTION =
  "Cliente independente para Xbox Cloud Gaming e Remote Play do seu console. Baixe o APK para Android e TV Box ou o IPA para iPhone (iOS).";

const ROUTES = [
  { path: "/", title: HOME_TITLE, description: HOME_DESCRIPTION },
  {
    path: "/downloads",
    title: "Downloads — XTOYBOX para Android e iOS",
    description:
      "Última versão do XTOYBOX para Android (APK) e iPhone (IPA), com notas da versão e verificação do SHA-256.",
  },
  {
    path: "/xtoytouch",
    title: "XtoyTouch — Controles virtuais para Xbox Cloud Gaming",
    description:
      "Controles virtuais para Xbox Cloud Gaming no navegador, com HUDs por jogo, editor visual e um painel de ajustes pensado para uso durante a sessão.",
  },
  {
    path: "/seguranca-download",
    title: "Segurança do Download — XTOYBOX",
    description: "Confira a origem oficial, versão e SHA-256 do APK XTOYBOX para Android antes de instalar.",
  },
  {
    path: "/privacidade",
    title: "Política de Privacidade — XTOYBOX",
    description:
      "Como os apps XTOYBOX para Android e iOS e o site tratam login Microsoft, tokens, dados da conta Xbox, curtidas, permissões e anúncios.",
  },
  {
    path: "/termos",
    title: "Termos de Uso — XTOYBOX",
    description:
      "Condições de uso dos apps XTOYBOX para Android e iOS e do site: conta Microsoft, Remote Play, Xbox Cloud Gaming, instalação e atualizações.",
  },
];

const NAV = [
  ["/", "Início"],
  ["/downloads", "Downloads"],
  ["/seguranca-download", "Segurança do download"],
  ["/xtoytouch", "XtoyTouch"],
  ["/privacidade", "Privacidade"],
  ["/termos", "Termos de Uso"],
];

// ---------------------------------------------------------------------------------------------------
// Utilitários

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** JSON seguro dentro de <script>: impede que "</script>" ou "<!--" encerrem o bloco. */
function scriptJson(value) {
  return JSON.stringify(value).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026");
}

/**
 * Troca o valor (grupo 2) entre o prefixo (grupo 1) e o sufixo (grupo 3) de exatamente uma
 * ocorrência; qualquer outra quantidade interrompe o build. O valor entra por função, então
 * caracteres como "$" nunca são interpretados como padrão de substituição.
 */
function replaceOnce(html, pattern, value, label) {
  const matches = html.match(new RegExp(pattern.source, "g")) ?? [];
  if (matches.length !== 1) {
    throw new Error(
      `generate-route-html: esperado 1 ocorrência de ${label}, encontrado ${matches.length}.`,
    );
  }
  return html.replace(pattern, (_match, prefix, _old, suffix) => `${prefix}${value}${suffix}`);
}

function metaContent(attribute, key) {
  return new RegExp(`(<meta\\s+${attribute}="${key}"\\s+content=")([^"]*)(")`);
}

function insertOnce(html, marker, insertion, label) {
  const count = html.split(marker).length - 1;
  if (count !== 1) {
    throw new Error(`generate-route-html: esperado 1 ocorrência de ${label}, encontrado ${count}.`);
  }
  return html.replace(marker, () => insertion);
}

const VERSION_RE = /^\d+(?:\.\d+){1,3}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function normalizeVersion(value) {
  const version = String(value ?? "").trim().replace(/^v/i, "");
  return VERSION_RE.test(version) ? version : null;
}

function httpsUrl(value, { host, suffix } = {}) {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return null;
    if (host && url.hostname !== host) return null;
    if (suffix && !url.pathname.toLowerCase().endsWith(suffix)) return null;
    return url.toString();
  } catch {
    return null;
  }
}

function isoDate(value) {
  const date = String(value ?? "").slice(0, 10);
  return DATE_RE.test(date) ? date : null;
}

function brDate(iso) {
  if (!iso) return null;
  const [year, month, day] = iso.split("-");
  return `${day}/${month}/${year}`;
}

async function readJson(file) {
  try {
    return JSON.parse(await readFile(file, "utf8"));
  } catch (error) {
    console.warn(`generate-route-html: não foi possível ler ${path.relative(root, file)} (${error.message}).`);
    return null;
  }
}

// ---------------------------------------------------------------------------------------------------
// Dados das versões publicadas (mesmas regras de api/_android-release.js e StoreButtons.tsx)

async function loadAndroidRelease() {
  const data = await readJson(path.join(distDir, "latest.json"));
  if (!data) return null;
  if (data.platform && data.platform !== "android") return null;
  const version = normalizeVersion(data.latestVersionName);
  if (!version) {
    console.warn("generate-route-html: latest.json sem versão Android numérica; dados do Android omitidos.");
    return null;
  }
  const apkUrl =
    httpsUrl(data.apkUrl, { suffix: ".apk" }) ?? `${RELEASE_DOWNLOAD_BASE}/XTOYBOX-v${version}.apk`;
  const releaseNotes = Array.isArray(data.releaseNotes)
    ? data.releaseNotes.filter((note) => typeof note === "string" && note.trim()).map((note) => note.trim())
    : [];
  return {
    version,
    versionCode: Number.isInteger(data.latestVersionCode) ? data.latestVersionCode : null,
    apkUrl,
    publishedAt: isoDate(data.publishedAt),
    releaseTitle: typeof data.releaseTitle === "string" ? data.releaseTitle.trim() : null,
    releaseNotes,
  };
}

async function loadIosRelease() {
  const data = await readJson(path.join(distDir, "latest-ios.json"));
  if (!data) return null;
  if (data.platform && data.platform !== "ios") return null;
  const version = normalizeVersion(data.latestVersionName);
  const ipaUrl = httpsUrl(data.ipaUrl, { host: "github.com", suffix: ".ipa" });
  if (!version || !ipaUrl) {
    console.warn("generate-route-html: latest-ios.json sem versão ou ipaUrl válidos; dados do iOS omitidos.");
    return null;
  }
  return { version, ipaUrl, publishedAt: isoDate(data.publishedAt) };
}

async function loadXtoyTouchVersion() {
  try {
    const meta = await readFile(path.join(distDir, "xtoytouch", "XtoyTouch.meta.js"), "utf8");
    return normalizeVersion(meta.match(/@version\s+(\S+)/)?.[1]) ?? null;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------------------------------
// Dados estruturados (schema.org)

function androidApp(android) {
  return {
    "@type": "SoftwareApplication",
    "@id": `${SITE_ORIGIN}/#app-android`,
    name: "XTOYBOX para Android",
    alternateName: "XTOYBOX",
    description:
      "Cliente independente para Xbox Cloud Gaming e Remote Play do console Xbox em celulares e TV Box Android.",
    applicationCategory: "GameApplication",
    operatingSystem: "Android 8.0 ou superior",
    softwareVersion: android.version,
    ...(android.publishedAt ? { dateModified: android.publishedAt } : {}),
    downloadUrl: android.apkUrl,
    fileFormat: "application/vnd.android.package-archive",
    url: `${SITE_ORIGIN}/downloads`,
    image: LOGO_URL,
    inLanguage: "pt-BR",
    isAccessibleForFree: true,
  };
}

function iosApp(ios) {
  return {
    "@type": "SoftwareApplication",
    "@id": `${SITE_ORIGIN}/#app-ios`,
    name: "XTOYBOX para iOS",
    alternateName: "XTOYBOX",
    description: "Cliente independente para Xbox Cloud Gaming no iPhone, distribuído como arquivo IPA.",
    applicationCategory: "GameApplication",
    operatingSystem: "iOS",
    softwareVersion: ios.version,
    ...(ios.publishedAt ? { dateModified: ios.publishedAt } : {}),
    downloadUrl: ios.ipaUrl,
    url: `${SITE_ORIGIN}/downloads`,
    image: LOGO_URL,
    inLanguage: "pt-BR",
    isAccessibleForFree: true,
  };
}

function structuredData(routePath, { android, ios }) {
  const apps = [android ? androidApp(android) : null, ios ? iosApp(ios) : null].filter(Boolean);
  if (routePath === "/") {
    return {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "WebSite",
          "@id": `${SITE_ORIGIN}/#website`,
          url: `${SITE_ORIGIN}/`,
          name: "XTOYBOX",
          description: HOME_DESCRIPTION,
          inLanguage: "pt-BR",
        },
        ...apps,
      ],
    };
  }
  if (routePath === "/downloads" && apps.length > 0) {
    return { "@context": "https://schema.org", "@graph": apps };
  }
  return null;
}

// ---------------------------------------------------------------------------------------------------
// Conteúdo em HTML puro (o mesmo texto das páginas React)

function link(href, text, external = false) {
  const extra = external ? ' target="_blank" rel="noreferrer"' : "";
  return `<a href="${escapeHtml(href)}"${extra}>${escapeHtml(text)}</a>`;
}

function staticShell(routePath, body) {
  const nav = NAV.map(([href, label]) =>
    `<li>${href === routePath ? `<span aria-current="page">${escapeHtml(label)}</span>` : link(href, label)}</li>`,
  ).join("");
  return (
    `<div class="xt-static">` +
    `<header><p>${link("/", "XTOYBOX")}</p><nav aria-label="Principal"><ul>${nav}</ul></nav></header>` +
    `<main>${body}</main>` +
    `<footer><p>O XTOYBOX é um projeto independente, sem afiliação com a Microsoft ou o Xbox. ` +
    `${link(DISCORD_URL, "Discord", true)} · ${link(`mailto:${SUPPORT_EMAIL}`, SUPPORT_EMAIL)}</p></footer>` +
    `</div>`
  );
}

function androidLine(android) {
  const date = brDate(android.publishedAt);
  return (
    `<li><strong>Android</strong> (celular e TV Box): versão ${escapeHtml(android.version)}` +
    `${date ? `, publicada em ${date}` : ""}. ${link(ANDROID_DOWNLOAD_URL, "Baixar APK para Android")}</li>`
  );
}

function iosLine(ios) {
  const date = brDate(ios.publishedAt);
  return (
    `<li><strong>iOS</strong> (iPhone): versão ${escapeHtml(ios.version)}${date ? `, publicada em ${date}` : ""}. ` +
    `${link(IOS_DOWNLOAD_URL, "Baixar IPA para iOS")}</li>`
  );
}

function homeBody({ android, ios }) {
  const downloads = [android ? androidLine(android) : "", ios ? iosLine(ios) : ""].join("");
  return [
    `<h1>Seu Xbox em mais telas.</h1>`,
    `<p>Jogos compatíveis na nuvem no Android e no iPhone, e Remote Play do seu console no Android.</p>`,
    downloads ? `<h2>Download</h2><ul>${downloads}</ul>` : "",
    `<p>Os arquivos são publicados na ${link(RELEASE_PAGE, "Release oficial no GitHub", true)}. ` +
      `${link("/seguranca-download", "Confira a origem e o SHA-256 do APK")}.</p>`,
    `<h2>Duas formas de jogar</h2>`,
    `<h3>Remote Play</h3><p>Transmita o jogo do seu próprio console Xbox para o celular ou a TV Box. É preciso ter um console compatível.</p>`,
    `<h3>Jogos na nuvem</h3><p>Acesse títulos compatíveis oferecidos pelo serviço oficial da Microsoft. A disponibilidade depende da sua conta e da sua região.</p>`,
    `<p>O XTOYBOX não opera servidores próprios de cloud gaming.</p>`,
    `<h2>Recursos</h2><dl>` +
      `<dt>Plataforma</dt><dd>Android, TV Box e iPhone</dd>` +
      `<dt>Controle</dt><dd>Toque ou controle</dd>` +
      `<dt>Biblioteca</dt><dd>Sua biblioteca do console</dd>` +
      `<dt>Verificação</dt><dd>${link("/seguranca-download", "Release pública com SHA-256")}</dd></dl>`,
    `<h2>Ajuda</h2>`,
    `<h3>É um serviço próprio de cloud gaming?</h3><p>Não. O XTOYBOX organiza o acesso ao Remote Play e a experiências compatíveis disponibilizadas pela Microsoft.</p>`,
    `<h3>Preciso de um console Xbox?</h3><p>Para Remote Play, sim. Na nuvem, depende da sua conta, região e do serviço oficial.</p>`,
    `<h3>Quais dispositivos?</h3><p>${escapeHtml(DEVICES_ANSWER)}</p>`,
    `<p>${link(DISCORD_URL, "Entrar no Discord", true)}: avisos de versões e dúvidas.</p>`,
  ].join("");
}

// Mesmo texto da pergunta "Quais dispositivos?" em src/routes/index-refined.tsx.
const DEVICES_ANSWER =
  "Celulares e TV Box com Android e iPhone com iOS. No iPhone, o XTOYBOX é distribuído como arquivo IPA e transmite jogos da nuvem; o Remote Play está disponível no Android.";

function downloadsBody({ android, ios }, locale) {
  const parts = [`<h1>XTOYBOX</h1>`, `<p>Remote Play e jogos compatíveis na nuvem.</p>`];
  if (android) {
    const date = brDate(android.publishedAt);
    parts.push(
      `<h2>Android (APK)</h2><dl>` +
        `<dt>Versão atual</dt><dd>${escapeHtml(android.version)}</dd>` +
        `<dt>Compatível com</dt><dd>Android e TV Box</dd>` +
        (date ? `<dt>Atualizado em</dt><dd>${date}</dd>` : "") +
        `</dl>`,
      `<p>${link(ANDROID_DOWNLOAD_URL, "Baixar APK")}</p>`,
    );
    if (android.releaseNotes.length > 0) {
      parts.push(
        `<h2>Notas da versão</h2><h3>O que mudou na ${escapeHtml(android.version)}</h3>` +
          android.releaseNotes.map((note) => `<p${locale !== "pt-BR" && !hasTranslation(note) ? ' lang="pt-BR"' : ""}>${escapeHtml(note)}</p>`).join(""),
      );
    }
    parts.push(`<p>${link("/seguranca-download", "Conferir origem e SHA-256 do APK")}</p>`);
  }
  parts.push(`<h2>iPhone (iOS)</h2>`);
  if (ios) {
    const date = brDate(ios.publishedAt);
    parts.push(
      `<p>v${escapeHtml(ios.version)} — ${link(IOS_DOWNLOAD_URL, "Baixar IPA")}</p>` +
        `<p>Arquivo IPA para instalação fora da App Store${date ? `, atualizado em ${date}` : ""}.</p>`,
    );
  } else {
    parts.push(`<p>Nenhuma versão iOS publicada no momento.</p>`);
  }
  return parts.join("");
}

function securityBody({ android }) {
  const parts = [
    `<h1>Segurança do download</h1>`,
    `<p>Informações para você confirmar a origem e a integridade do APK antes de instalar.</p>`,
    `<h2>Arquivo publicado na Release oficial</h2>`,
    `<p>O botão de download do site redireciona para o asset público da Release do projeto no GitHub. O site não reconstrói nem altera o APK durante esse redirecionamento.</p>`,
  ];
  if (android) {
    parts.push(
      `<h2>Versão pública atual</h2><dl>` +
        `<dt>Arquivo</dt><dd>XTOYBOX-v${escapeHtml(android.version)}.apk</dd>` +
        `<dt>Versão</dt><dd>${escapeHtml(android.version)}</dd>` +
        `<dt>Origem</dt><dd>GitHub Release</dd></dl>`,
      `<p>O SHA-256 do arquivo é lido da Release oficial e exibido nesta página. O SHA-256 funciona como uma impressão digital do arquivo: se o valor calculado no APK que você recebeu for diferente, não instale esse arquivo e faça o download novamente pela fonte oficial.</p>`,
    );
  }
  parts.push(
    `<p>${link(ANDROID_DOWNLOAD_URL, "Baixar APK oficial")} · ${link(RELEASE_PAGE, "Ver Release no GitHub", true)}</p>`,
    `<h2>Como verificar</h2>`,
    `<p>Usuários que desejarem uma conferência técnica podem calcular o SHA-256 do APK com um gerenciador de arquivos ou uma ferramenta de checksum compatível com o aparelho e comparar o resultado, caractere por caractere, com o valor publicado nesta página.</p>`,
    `<h2>Encontrou algo diferente?</h2>`,
    `<p>Não instale o arquivo e entre em contato com o projeto para que possamos verificar: ${link(`mailto:${SUPPORT_EMAIL}`, SUPPORT_EMAIL)}.</p>`,
  );
  return parts.join("");
}

function xtoyTouchBody({ xtoyTouchVersion }) {
  return [
    `<h1>XtoyTouch</h1>`,
    `<p>Controles virtuais para Xbox Cloud Gaming no navegador, com HUDs por jogo, editor visual e um painel de ajustes pensado para uso durante a sessão.</p>`,
    `<p>${xtoyTouchVersion ? `Versão ${escapeHtml(xtoyTouchVersion)} · ` : ""}Licença MIT</p>`,
    `<p>${link(XTOYTOUCH_INSTALL_URL, "Instalar XtoyTouch")}</p>`,
    `<p>Requer um gerenciador de userscripts compatível. As atualizações automáticas dependem do suporte e das configurações do gerenciador instalado.</p>`,
    `<h2>Feito para jogar pelo toque.</h2>`,
    `<h3>HUD virtual</h3><p>Controles de toque sobre o streaming com perfis de HUD para diferentes jogos.</p>`,
    `<h3>Editor de HUD</h3><p>Mova, redimensione e organize os controles diretamente na área de jogo.</p>`,
    `<h3>Painel de ajustes</h3><p>Configurações do script reunidas em uma interface própria e acessível durante o uso.</p>`,
    `<h2>Três passos.</h2><ol>` +
      `<li>Instale um gerenciador: use um gerenciador compatível, como Tampermonkey, Violentmonkey ou Userscripts.</li>` +
      `<li>Abra o instalador: toque em “Instalar XtoyTouch” e confirme a instalação no seu gerenciador.</li>` +
      `<li>Abra o Xbox Cloud Gaming: com o script ativado, acesse o xCloud pelo navegador compatível.</li></ol>`,
    `<h3>Novas versões sem reinstalar tudo.</h3>`,
    `<p>O XtoyTouch informa ao gerenciador onde consultar a versão atual e onde baixar o arquivo completo. Quando uma versão mais nova for publicada, gerenciadores compatíveis podem detectar a mudança e oferecer ou aplicar a atualização.</p>`,
  ].join("");
}

function privacyBody() {
  return [
    `<h1>Política de Privacidade</h1>`,
    `<p>O que os apps acessam, o que fica no seu aparelho e o que o site recebe.</p>`,
    `<h2>Em resumo</h2>`,
    `<p>Sua senha da Microsoft é digitada só nas páginas da Microsoft: o XTOYBOX não a recebe nem a guarda. Os tokens de acesso emitidos após o login ficam no armazenamento seguro do aparelho. Os apps não têm SDKs de análise, rastreamento ou anúncios, e o projeto não vende dados.</p>`,
    `<p>Esta política vale para o app XTOYBOX para Android (celular e TV Box), para o app XTOYBOX para iOS (iPhone) e para o site xtoybox.cloud. Dúvidas: ${link(`mailto:${SUPPORT_EMAIL}`, SUPPORT_EMAIL)}.</p>`,
  ].join("");
}

function termsBody() {
  return [
    `<h1>Termos de Uso</h1>`,
    `<p>Regras para usar os apps e o site XTOYBOX.</p>`,
    `<h2>Em resumo</h2>`,
    `<p>O XTOYBOX é gratuito e independente. Use com a sua própria conta, baixe só pelas fontes oficiais e lembre que o funcionamento depende dos serviços da Microsoft.</p>`,
    `<h2>1. O que é o XTOYBOX</h2>`,
    `<p>Um cliente para jogar pelo Xbox Cloud Gaming e pelo Remote Play do seu próprio console. No Android (celular e TV Box) estão disponíveis os dois modos; no iPhone, o Xbox Cloud Gaming. O XTOYBOX não opera servidores de jogos: a transmissão acontece entre o app e o seu console ou os servidores da Microsoft.</p>`,
    `<p>Dúvidas: ${link(`mailto:${SUPPORT_EMAIL}`, SUPPORT_EMAIL)}.</p>`,
  ].join("");
}

function staticBody(routePath, data, locale) {
  switch (routePath) {
    case "/":
      return homeBody(data);
    case "/downloads":
      return downloadsBody(data, locale);
    case "/seguranca-download":
      return securityBody(data);
    case "/xtoytouch":
      return xtoyTouchBody(data);
    case "/privacidade":
      return privacyBody();
    case "/termos":
      return termsBody();
    default:
      throw new Error(`generate-route-html: rota sem conteúdo estático: ${routePath}`);
  }
}

// ---------------------------------------------------------------------------------------------------
// Montagem

function releaseSnapshot({ android, ios }) {
  return {
    android: android
      ? {
          version: android.version,
          versionCode: android.versionCode,
          apkUrl: android.apkUrl,
          publishedAt: android.publishedAt,
          releaseNotes: android.releaseNotes,
        }
      : null,
    ios: ios ? { version: ios.version, ipaUrl: ios.ipaUrl, publishedAt: ios.publishedAt } : null,
  };
}

function renderRouteHtml(baseHtml, route, data, locale) {
  const title = escapeHtml(translate(route.title, locale));
  const description = escapeHtml(translate(route.description, locale));
  const url = `${SITE_ORIGIN}${localePath(route.path, locale)}`;

  let html = baseHtml;
  html = replaceOnce(html, /(<html\s+lang=")([^"]*)(")/, locale, "html lang");
  html = replaceOnce(html, metaContent("property", "og:locale"), ogLocale(locale), "og:locale");
  html = replaceOnce(html, /(<title>)([^<]*)(<\/title>)/, title, "<title>");
  html = replaceOnce(html, metaContent("name", "description"), description, "meta description");
  html = replaceOnce(html, /(<link\s+rel="canonical"\s+href=")([^"]*)(")/, url, "link canonical");
  html = replaceOnce(html, metaContent("property", "og:url"), url, "og:url");
  html = replaceOnce(html, metaContent("property", "og:title"), title, "og:title");
  html = replaceOnce(html, metaContent("property", "og:description"), description, "og:description");
  html = replaceOnce(html, metaContent("name", "twitter:title"), title, "twitter:title");
  html = replaceOnce(html, metaContent("name", "twitter:description"), description, "twitter:description");

  const jsonLd = localizeStructuredData(structuredData(route.path, data), locale);
  const headExtra =
    `    ${alternates(route.path)}\n` +
    (jsonLd ? `    <script type="application/ld+json">${scriptJson(jsonLd)}</script>\n` : "") +
    `    <script type="application/json" id="xt-release-data">${scriptJson(releaseSnapshot(data))}</script>\n`;
  html = insertOnce(html, "</head>", `${headExtra}  </head>`, "</head>");

  html = replaceOnce(
    html,
    /(<div id="root">)([^<]*)(<\/div>)/,
    localizeStaticShell(staticShell(route.path, staticBody(route.path, data, locale)), route.path, locale, data),
    '<div id="root">',
  );
  return html;
}

async function updateSitemap({ android, ios }) {
  const file = path.join(distDir, "sitemap.xml");
  let xml = await readFile(file, "utf8");
  const latest = [android?.publishedAt, ios?.publishedAt].filter(Boolean).sort().at(-1) ?? null;
  const lastmod = {
    "/": latest,
    "/downloads": latest,
    "/seguranca-download": android?.publishedAt ?? null,
  };
  for (const [routePath, date] of Object.entries(lastmod)) {
    if (!date) continue;
    const loc = `${SITE_ORIGIN}${routePath}`;
    const pattern = new RegExp(
      `(<loc>${loc.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&")}</loc>\\s*<lastmod>)([^<]*)(</lastmod>)`,
    );
    xml = replaceOnce(xml, pattern, date, `lastmod de ${loc} no sitemap.xml`);
  }
  await writeFile(file, expandSitemap(xml), "utf8");
}

// Roda sempre que o arquivo é executado (o vercel.json chama `node scripts/generate-route-html.mjs`).
// Falhas no modelo HTML encerram o build, para nunca publicar rewrites sem os arquivos de destino.
const baseHtml = await readFile(path.join(distDir, "index.html"), "utf8");
const android = await loadAndroidRelease();
const ios = await loadIosRelease();
const data = {
  android,
  ios,
  xtoyTouchVersion: await loadXtoyTouchVersion(),
};

for (const locale of LOCALES) {
  for (const route of ROUTES) {
    const routePath = localePath(route.path, locale);
    const outputDir = routePath === "/" ? distDir : path.join(distDir, routePath.replace(/^\//, ""));
    await mkdir(outputDir, { recursive: true });
    await writeFile(path.join(outputDir, "index.html"), renderRouteHtml(baseHtml, route, data, locale), "utf8");
  }
}
await updateSitemap(data);

console.log(
  `HTML por rota gerado: ${ROUTES.length * LOCALES.length} páginas (${LOCALES.join(", ")}) ` +
    `(Android ${android?.version ?? "indisponível"}, iOS ${ios?.version ?? "indisponível"}).`,
);
