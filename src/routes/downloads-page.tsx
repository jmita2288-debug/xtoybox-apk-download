import { t, getLocale, localPath, hasTranslation } from "@/lib/i18n";
import { useEffect, useState } from "react";
import { ChevronRight } from "lucide-react";
import logo from "@/assets/logo-x.webp";
import { fetchApkMetadata, fallbackLatestMetadata, type ApkMetadata } from "@/lib/apkMetadata";
import { usePageMetadata } from "@/lib/page-metadata";
import { IOS_DOWNLOAD_URL, fetchIosRelease, initialIosRelease, type IosRelease } from "@/lib/iosRelease";
import { CertificateNotice } from "@/components/xt/CertificateNotice";
import { DownloadButton } from "@/components/xt/DownloadButton";
import { SiteShell } from "@/components/xt/SiteChrome";
import { formatReleaseDate, galleryScreens } from "./index-refined";

// Versões antigas não aparecem mais no site: a página mostra só as versões oficiais atuais
// (Android e iOS). Os arquivos antigos continuam na Release `xtoybox-latest` e os links
// /downloads/XTOYBOX-v{versão}.apk continuam redirecionando (vercel.json); nada foi apagado.

function createFallbackApkMetadata(): ApkMetadata {
  return {
    appName: fallbackLatestMetadata.appName ?? "XTOYBOX",
    versionName: fallbackLatestMetadata.latestVersionName,
    versionCode: fallbackLatestMetadata.latestVersionCode,
    apkUrl: fallbackLatestMetadata.apkUrl,
    pageUrl: fallbackLatestMetadata.pageUrl,
    releaseNotes: fallbackLatestMetadata.releaseNotes ?? [],
    publishedAt: fallbackLatestMetadata.publishedAt ?? null,
    lastUpdated: fallbackLatestMetadata.publishedAt ?? null,
    downloadsTotal: null,
    apkSizeBytes: null,
    apkSizeFormatted: null,
    source: "fallback",
    latest: fallbackLatestMetadata,
  };
}

export function DownloadsPage() {
  const [apkMetadata, setApkMetadata] = useState<ApkMetadata>(() => createFallbackApkMetadata());

  usePageMetadata(
    t("Downloads — XTOYBOX para Android e iOS"),
    t("Última versão do XTOYBOX para Android (APK) e iPhone (IPA), com notas da versão e verificação do SHA-256."),
    "/downloads",
  );

  const [iosRelease, setIosRelease] = useState<IosRelease | null>(() => initialIosRelease());

  useEffect(() => {
    let active = true;
    fetchIosRelease().then((release) => {
      if (active && release) setIosRelease(release);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    fetchApkMetadata()
      .then((metadata) => {
        if (active) setApkMetadata(metadata);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const releaseDate = formatReleaseDate(apkMetadata.lastUpdated ?? apkMetadata.publishedAt);
  const iosReleaseDate = formatReleaseDate(iosRelease?.publishedAt ?? null);

  return (
    <SiteShell page="downloads">
      <div className="xt-wrap xt-page">
        <a className="xt-crumb" href={localPath("/")}>
          <ChevronRight className="xt-i" />
          {t("Início")}
        </a>

        <div className="xt-apphead">
          <img className="xt-apphead__icon xt-appr__icon--logo" src={logo} width={104} height={104} alt="" />
          <div>
            <h1 translate="no">XTOYBOX</h1>
            <p>{t("Remote Play e jogos compatíveis na nuvem.")}</p>
          </div>
          <DownloadButton href="/api/download">{t("Baixar APK")}</DownloadButton>
        </div>

        <dl className="xt-specs">
          <div>
            <dt>{t("Versão atual")}</dt>
            <dd translate="no">{apkMetadata.versionName}</dd>
          </div>
          <div>
            <dt>{t("Tamanho")}</dt>
            <dd>{apkMetadata.apkSizeFormatted ?? t("Indisponível")}</dd>
          </div>
          <div>
            <dt>{t("Compatível com")}</dt>
            <dd>{t("Android e TV Box")}</dd>
          </div>
          <div>
            <dt>{t("Atualizado em")}</dt>
            <dd>{releaseDate ?? t("Indisponível")}</dd>
          </div>
        </dl>

        <h2 className="xt-h2 xt-h2--sm" style={{ marginTop: 0 }}>
          {t("Capturas de tela")}
        </h2>
        <CertificateNotice />
        <div className="xt-rail xt-shots-page" tabIndex={0} role="group" aria-label={t("Capturas de tela do aplicativo")}>
          {galleryScreens.map((screen) => (
            <figure key={screen.label}>
              <img src={screen.src} width={420} height={746} alt={screen.alt} loading="lazy" decoding="async" />
              <figcaption>
                <b>{screen.label}</b>
                {screen.note}
              </figcaption>
            </figure>
          ))}
        </div>

        <div className="xt-dgrid">
          <div>
            {apkMetadata.releaseNotes.length > 0 ? (
              <>
                <h2 className="xt-h2 xt-h2--sm">{t("Notas da versão")}</h2>
                <details className="xt-notes">
                  <summary>
                    {t("O que mudou na") + " "} {apkMetadata.versionName}
                    <ChevronRight className="xt-i" />
                  </summary>
                  <div>
                    {getLocale() !== "pt-BR" && apkMetadata.releaseNotes.some((note) => !hasTranslation(note)) && <p>{t("Notas sem tradução são exibidas no idioma original.")}</p>}
                    {apkMetadata.releaseNotes.map((note) => (
                      <p key={note} lang={hasTranslation(note) ? undefined : "pt-BR"}>{t(note)}</p>
                    ))}
                  </div>
                </details>
              </>
            ) : null}
            <p>
              <a className="xt-link" href={localPath("/seguranca-download")}>
                {t("Conferir origem e SHA-256 do APK")}
              </a>
            </p>
          </div>
          <div>
            <h2 className="xt-h2 xt-h2--sm" style={{ marginTop: 0 }}>
              iPhone (iOS)
            </h2>
            {iosRelease ? (
              <>
                <ul className="xt-old" data-reveal>
                  <li>
                    <b translate="no">v{iosRelease.version}</b>
                    <DownloadButton
                      variant="secondary"
                      href={IOS_DOWNLOAD_URL}
                      aria-label={t("Baixar XTOYBOX para iOS, versão {version} (arquivo IPA)", { version: iosRelease.version })}
                    >
                      {t("Baixar IPA")}
                    </DownloadButton>
                  </li>
                </ul>
                <p className="xt-empty">
                  {t("Arquivo IPA para instalação fora da App Store")}
                  {iosReleaseDate ? t(", atualizado em {date}", { date: iosReleaseDate }) : ""}.
                </p>
              </>
            ) : (
              <p className="xt-empty">{t("Nenhuma versão iOS publicada no momento.")}</p>
            )}
          </div>
        </div>
      </div>
    </SiteShell>
  );
}
