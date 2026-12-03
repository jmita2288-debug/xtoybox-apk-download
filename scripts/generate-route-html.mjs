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

export const ROUTES = [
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

/** Substitui exatamente uma ocorrência; qualquer outra quantidade interrompe o build. */
function replaceOnce(html, pattern, replacement, label) {
  const matches =
    html.match(new RegExp(pattern.source, `${pattern.flags.replace("g", "")}g`)) ?? [];
  if (matches.length !== 1) {
    throw new Error(
      `generate-route-html: esperado 1 ocorrência de ${label}, encontrado ${matches.length}.`,
    );
  }
  return html.replace(pattern, replacement);
}

function metaContent(attribute, key) {
  return new RegExp(`(<meta\\s+${attribute}="${key}"\\s+content=")[^"]*(")`);
}

export function renderRouteHtml(baseHtml, route) {
  const title = escapeHtml(route.title);
  const description = escapeHtml(route.description);
  const url = `${SITE_ORIGIN}${route.path}`;

  let html = baseHtml;
  html = replaceOnce(html, /<title>[^<]*<\/title>/, `<title>${title}</title>`, "<title>");
  html = replaceOnce(
    html,
    metaContent("name", "description"),
    `$1${description}$2`,
    "meta description",
  );
  html = replaceOnce(
    html,
    /(<link\s+rel="canonical"\s+href=")[^"]*(")/,
    `$1${url}$2`,
    "link canonical",
  );
  html = replaceOnce(html, metaContent("property", "og:url"), `$1${url}$2`, "og:url");
  html = replaceOnce(html, metaContent("property", "og:title"), `$1${title}$2`, "og:title");
  html = replaceOnce(
    html,
    metaContent("property", "og:description"),
    `$1${description}$2`,
    "og:description",
  );
  html = replaceOnce(html, metaContent("name", "twitter:title"), `$1${title}$2`, "twitter:title");
  html = replaceOnce(
    html,
    metaContent("name", "twitter:description"),
    `$1${description}$2`,
    "twitter:description",
  );
  return html;
}

async function main() {
  const baseHtml = await readFile(path.join(distDir, "index.html"), "utf8");

  for (const route of ROUTES) {
    const outputDir = path.join(distDir, route.path.replace(/^\//, ""));
    await mkdir(outputDir, { recursive: true });
    await writeFile(path.join(outputDir, "index.html"), renderRouteHtml(baseHtml, route), "utf8");
  }

  console.log(`HTML por rota gerado: ${ROUTES.map((route) => route.path).join(", ")}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}
