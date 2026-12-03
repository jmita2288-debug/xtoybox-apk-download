// Gera um HTML de entrada por página pública (dist/<rota>/index.html) a partir do dist/index.html.
//
// Todas as rotas usam o mesmo app React. Sem este passo, o HTML entregue em /downloads, /termos etc.
// é o da página inicial: título, descrição e <link rel="canonical"> apontando para "/". O JavaScript
// corrige o canonical depois, mas o Google recomenda que o canonical do HTML original seja o mesmo que
// o JavaScript define. Aqui só trocamos as metatags de cada rota: scripts (inclusive o AdSense), CSS e
// <body> continuam idênticos ao index.html.
//
// Os títulos e descrições abaixo são os mesmos definidos em tempo de execução por usePageMetadata
// (src/routes/downloads-page.tsx e src/routes/legal-pages.tsx) e por src/routes/xtoytouch.tsx.
// Ao alterar um deles, altere o outro.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SITE_ORIGIN = "https://xtoybox.cloud";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const distDir = path.join(root, "dist");

const ROUTES = [
  {
    path: "/downloads",
    title: "Downloads — XTOYBOX",
    description:
      "Baixe a versão mais recente do XTOYBOX para Android, leia as notas da versão e acesse versões anteriores.",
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
    description: "Confira a origem oficial, versão e SHA-256 do APK XTOYBOX antes de instalar.",
  },
  {
    path: "/privacidade",
    title: "Política de Privacidade — XTOYBOX",
    description:
      "Como o aplicativo e o site XTOYBOX tratam autenticação Microsoft/Xbox, dados da conta, armazenamento local, permissões e suporte.",
  },
  {
    path: "/termos",
    title: "Termos de Uso — XTOYBOX",
    description:
      "Condições de uso do aplicativo e do site XTOYBOX, incluindo conta Xbox, Remote Play, Cloud Gaming, permissões, APK e atualizações.",
  },
];

function escapeHtml(value) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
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

function renderRouteHtml(baseHtml, route) {
  const title = escapeHtml(route.title);
  const description = escapeHtml(route.description);
  const url = `${SITE_ORIGIN}${route.path}`;

  let html = baseHtml;
  html = replaceOnce(html, /(<title>)([^<]*)(<\/title>)/, title, "<title>");
  html = replaceOnce(html, metaContent("name", "description"), description, "meta description");
  html = replaceOnce(html, /(<link\s+rel="canonical"\s+href=")([^"]*)(")/, url, "link canonical");
  html = replaceOnce(html, metaContent("property", "og:url"), url, "og:url");
  html = replaceOnce(html, metaContent("property", "og:title"), title, "og:title");
  html = replaceOnce(
    html,
    metaContent("property", "og:description"),
    description,
    "og:description",
  );
  html = replaceOnce(html, metaContent("name", "twitter:title"), title, "twitter:title");
  html = replaceOnce(
    html,
    metaContent("name", "twitter:description"),
    description,
    "twitter:description",
  );
  return html;
}

// Roda sempre que o arquivo é executado (o vercel.json chama `node scripts/generate-route-html.mjs`).
// Qualquer falha encerra o build com erro, para nunca publicar rewrites sem os arquivos de destino.
const baseHtml = await readFile(path.join(distDir, "index.html"), "utf8");

for (const route of ROUTES) {
  const outputDir = path.join(distDir, route.path.replace(/^\//, ""));
  await mkdir(outputDir, { recursive: true });
  await writeFile(path.join(outputDir, "index.html"), renderRouteHtml(baseHtml, route), "utf8");
}

console.log(`HTML por rota gerado: ${ROUTES.map((route) => route.path).join(", ")}`);
