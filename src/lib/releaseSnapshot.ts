/**
 * Versões publicadas no momento do deploy.
 *
 * scripts/generate-route-html.mjs copia public/latest.json e public/latest-ios.json (gravados pelo
 * XTOYBOX Dashboard) para <script type="application/json" id="xt-release-data"> em cada HTML. Assim a
 * primeira renderização já mostra a versão publicada, em vez de um valor fixo no código, mesmo antes
 * de as consultas em tempo de execução responderem. Sem o script (ex.: `vite dev`), retorna null.
 */
export type ReleaseSnapshot = {
  android: {
    version: string;
    versionCode: number | null;
    apkUrl: string;
    publishedAt: string | null;
    releaseNotes: string[];
  } | null;
  ios: { version: string; ipaUrl: string; publishedAt: string | null } | null;
};

const VERSION_RE = /^\d+(?:\.\d+){1,3}$/;

function httpsUrl(value: unknown, host?: string): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return null;
    if (host && url.hostname !== host) return null;
    return url.toString();
  } catch {
    return null;
  }
}

function text(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function parse(raw: string): ReleaseSnapshot | null {
  const data = JSON.parse(raw) as {
    android?: Record<string, unknown> | null;
    ios?: Record<string, unknown> | null;
  };

  const a = data.android;
  const androidVersion = text(a?.version);
  const apkUrl = httpsUrl(a?.apkUrl);
  const android =
    a && androidVersion && VERSION_RE.test(androidVersion) && apkUrl
      ? {
          version: androidVersion,
          versionCode: typeof a.versionCode === "number" ? a.versionCode : null,
          apkUrl,
          publishedAt: text(a.publishedAt),
          releaseNotes: Array.isArray(a.releaseNotes)
            ? a.releaseNotes.filter(
                (note): note is string => typeof note === "string" && note.trim() !== "",
              )
            : [],
        }
      : null;

  const i = data.ios;
  const iosVersion = text(i?.version);
  const ipaUrl = httpsUrl(i?.ipaUrl, "github.com");
  const ios =
    i && iosVersion && VERSION_RE.test(iosVersion) && ipaUrl
      ? { version: iosVersion, ipaUrl, publishedAt: text(i.publishedAt) }
      : null;

  return android || ios ? { android, ios } : null;
}

let cached: ReleaseSnapshot | null | undefined;

export function readReleaseSnapshot(): ReleaseSnapshot | null {
  if (cached !== undefined) return cached;
  cached = null;
  if (typeof document === "undefined") return cached;
  const element = document.getElementById("xt-release-data");
  if (!element?.textContent) return cached;
  try {
    cached = parse(element.textContent);
  } catch {
    cached = null;
  }
  return cached;
}
