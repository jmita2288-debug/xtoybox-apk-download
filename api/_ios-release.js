import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { REPO_OWNER, REPO_NAME, BRANCH, normalizeVersion } from './_android-release.js';

/**
 * Versão iOS publicada pelo XTOYBOX Dashboard (xtoybox-admin).
 *
 * O Dashboard envia `XTOYBOX-v<versão>.ipa` para a Release `xtoybox-latest` e grava
 * `public/latest-ios.json`. Mesmas garantias do Android, separadas por plataforma:
 *  - `platform`, quando existir, precisa ser "ios";
 *  - o link precisa ser https em github.com e terminar em `.ipa` (nunca `.apk`);
 *  - o contador só soma assets `.ipa` da Release.
 *
 * Contagem: o GitHub registra cada download no `download_count` do asset. O site não
 * mantém contador próprio, então cliques, recarregamentos e bots que não baixam o
 * arquivo não entram no total, e um download nunca é contado duas vezes.
 */
const IPA_ASSET_RE = /^XTOYBOX-v(\d+(?:\.\d+){1,3})\.ipa$/i;

// Se um IPA antigo for apagado da Release, some aqui a contagem final dele para o total não cair.
export const ARCHIVED_IPA_DOWNLOADS = 0;

export function ipaVersionFromAssetName(name) {
  const match = String(name || '').match(IPA_ASSET_RE);
  return match ? match[1] : null;
}

/** https em github.com e caminho terminando em .ipa. */
export function isIpaUrl(value) {
  try {
    const url = new URL(String(value || ''));
    return (
      url.protocol === 'https:' &&
      url.hostname === 'github.com' &&
      url.pathname.toLowerCase().endsWith('.ipa')
    );
  } catch {
    return false;
  }
}

/** Metadados iOS válidos ou null (Android, versão inválida, link que não é .ipa). */
export function parseIosLatest(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
  const platform = String(data.platform ?? 'ios').trim().toLowerCase();
  if (platform !== 'ios') return null;
  const version = normalizeVersion(data.latestVersionName);
  if (!version || !isIpaUrl(data.ipaUrl)) return null;
  const ipaUrl = String(data.ipaUrl).trim();
  const urlName = decodeURIComponent(new URL(ipaUrl).pathname.split('/').pop() || '');
  return {
    platform: 'ios',
    latestVersionName: version,
    ipaUrl,
    assetName: IPA_ASSET_RE.test(urlName) ? urlName : `XTOYBOX-v${version}.ipa`,
    publishedAt: typeof data.publishedAt === 'string' ? data.publishedAt : null,
    releaseTitle: typeof data.releaseTitle === 'string' ? data.releaseTitle : null,
  };
}

function readLocalJson(fileName) {
  const __dirname = dirname(fileURLToPath(import.meta.url));
  const candidates = [
    resolve(__dirname, `../public/${fileName}`),
    resolve(__dirname, `../dist/${fileName}`),
    resolve(process.cwd(), `public/${fileName}`),
    resolve(process.cwd(), `dist/${fileName}`),
  ];
  for (const filePath of candidates) {
    try {
      return JSON.parse(readFileSync(filePath, 'utf8'));
    } catch {
      // próximo candidato
    }
  }
  return null;
}

/** Lê public/latest-ios.json (local, depois o arquivo publicado no GitHub). Sem versão válida, null. */
export async function loadIosLatest() {
  const local = parseIosLatest(readLocalJson('latest-ios.json'));
  if (local) return local;

  try {
    const response = await fetch(
      `https://raw.githubusercontent.com/${REPO_OWNER}/${REPO_NAME}/${BRANCH}/public/latest-ios.json?t=${Date.now()}`,
      { cache: 'no-store' },
    );
    if (response.ok) return parseIosLatest(await response.json());
  } catch {
    // sem iOS publicado
  }
  return null;
}

export function ipaAssetsOf(release) {
  return (Array.isArray(release?.assets) ? release.assets : []).filter((asset) =>
    ipaVersionFromAssetName(asset?.name),
  );
}

/** Soma dos downloads de todos os IPAs da Release (todas as versões publicadas). */
export function iosTotalDownloads(release) {
  let total = ARCHIVED_IPA_DOWNLOADS;
  for (const asset of ipaAssetsOf(release)) {
    total += Math.max(0, Number(asset.download_count || 0));
  }
  return total;
}

export function currentIpaAsset(release, latest) {
  if (!latest) return null;
  const assets = ipaAssetsOf(release);
  return (
    assets.find((asset) => asset.name === latest.assetName) ||
    assets.find((asset) => ipaVersionFromAssetName(asset.name) === latest.latestVersionName) ||
    null
  );
}
