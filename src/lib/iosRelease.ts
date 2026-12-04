import { readReleaseSnapshot } from "./releaseSnapshot";

/**
 * Versão iOS publicada (public/latest-ios.json + .ipa na Release `xtoybox-latest`).
 *
 * Os botões apontam para /api/download-ios, que redireciona para o IPA atual. O GitHub conta o
 * download no asset .ipa, como acontece com o APK em /api/download.
 */
export const IOS_DOWNLOAD_URL = "/api/download-ios";

const IOS_MANIFEST_URL = "/latest-ios.json";
const IOS_RELEASE_API =
  "https://api.github.com/repos/jmita2288-debug/xtoybox-apk-download/releases/tags/xtoybox-latest";
const IPA_ASSET_RE = /^XTOYBOX-v(\d+(?:\.\d+){1,3})\.ipa$/i;

export type IosRelease = { version: string; url: string; publishedAt: string | null };

function validGitHubAssetUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname === "github.com" ? url.toString() : null;
  } catch {
    return null;
  }
}

function normalizeVersion(value: unknown): string | null {
  const version = String(value ?? "").trim().replace(/^v/i, "");
  return /^\d+(?:\.\d+){1,3}$/.test(version) ? version : null;
}

function compareVersions(a: string, b: string) {
  const left = a.split(".").map(Number);
  const right = b.split(".").map(Number);
  for (let i = 0; i < Math.max(left.length, right.length); i += 1) {
    const difference = (left[i] ?? 0) - (right[i] ?? 0);
    if (difference !== 0) return difference;
  }
  return 0;
}

/** Versão publicada no deploy atual (embutida no HTML), sem esperar a rede. */
export function initialIosRelease(): IosRelease | null {
  const ios = readReleaseSnapshot()?.ios;
  return ios ? { version: ios.version, url: ios.ipaUrl, publishedAt: ios.publishedAt } : null;
}

export async function fetchIosRelease(): Promise<IosRelease | null> {
  try {
    const response = await fetch(`${IOS_MANIFEST_URL}?t=${Date.now()}`, {
      cache: "no-store",
      headers: { Accept: "application/json" },
    });
    if (response.ok) {
      const data = (await response.json()) as {
        platform?: string;
        latestVersionName?: string;
        ipaUrl?: string;
        publishedAt?: string;
      };
      const version = normalizeVersion(data.latestVersionName);
      const url = validGitHubAssetUrl(data.ipaUrl);
      if (version && url && (!data.platform || data.platform === "ios")) {
        return { version, url, publishedAt: data.publishedAt ?? null };
      }
    }
  } catch {
    // O manifesto pode ainda não estar disponível no deploy do site.
  }

  try {
    const response = await fetch(IOS_RELEASE_API, {
      cache: "no-store",
      headers: { Accept: "application/vnd.github+json" },
    });
    if (!response.ok) return null;
    const release = (await response.json()) as {
      assets?: Array<{ name?: string; browser_download_url?: string }>;
    };
    const candidates = (release.assets ?? [])
      .map((asset) => {
        const match = IPA_ASSET_RE.exec(String(asset.name ?? ""));
        const url = validGitHubAssetUrl(asset.browser_download_url);
        return match && url ? { version: match[1], url, publishedAt: null } : null;
      })
      .filter((item): item is IosRelease => item !== null)
      .sort((a, b) => compareVersions(b.version, a.version));
    return candidates[0] ?? null;
  } catch {
    return null;
  }
}

export { IPA_ASSET_RE };
