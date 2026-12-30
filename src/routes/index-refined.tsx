import { usePageMetadata } from "@/lib/page-metadata";
import { t, getLocale, localPath, hasTranslation } from "@/lib/i18n";
import { useEffect, useState } from "react";
import { ChevronRight } from "lucide-react";
import heroPhone from "@/assets/hero-phone.webp";
import heroPhoneSm from "@/assets/hero-phone-sm.webp";
import screenBiblioteca from "@/assets/screens/biblioteca.webp";
import screenPerfil from "@/assets/screens/perfil.webp";
import screenConquistas from "@/assets/screens/conquistas.webp";
import { fetchApkMetadata, fallbackLatestMetadata, type ApkMetadata } from "@/lib/apkMetadata";
import { AndroidShowcase } from "@/components/xt/AndroidShowcase";
import { CertificateNotice } from "@/components/xt/CertificateNotice";
import { DiscordIcon } from "@/components/xt/icons";
import { DISCORD_URL, SiteShell } from "@/components/xt/SiteChrome";
import { StoreButtons } from "@/components/xt/StoreButtons";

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

export function formatReleaseDate(value: string | null) {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Intl.DateTimeFormat(getLocale(), {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "UTC",
  }).format(parsed);
}

export const galleryScreens = [
  { src: screenBiblioteca, label: t("Biblioteca"), note: t("Sua biblioteca do console."), alt: t("Tela da biblioteca do XTOYBOX") },
  { src: screenPerfil, label: t("Perfil"), note: t("Conta e histórico."), alt: t("Tela de perfil do XTOYBOX") },
  { src: screenConquistas, label: t("Conquistas"), note: t("Progresso por jogo."), alt: t("Tela de conquistas do XTOYBOX") },
] as const;

export function RefinedIndex() {
  usePageMetadata(t("XTOYBOX — Site oficial e download para Android e iOS"), t("Cliente independente para Xbox Cloud Gaming e Remote Play do seu console. Baixe o APK para Android e TV Box ou o IPA para iPhone (iOS)."), "/");
  const [apkMetadata, setApkMetadata] = useState<ApkMetadata>(() => createFallbackApkMetadata());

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

  return (
    <SiteShell page="home">
      <section className="xt-hero" id="download">
        <div className="xt-hero__stage" aria-hidden="true">
          <img
            src={heroPhone}
            srcSet={`${heroPhoneSm} 560w, ${heroPhone} 1000w`}
            sizes="(min-width: 900px) 46vw, 88vw"
            width={1000}
            height={1469}
            alt=""
            decoding="async"
            fetchPriority="high"
          />
        </div>
        <div className="xt-wrap xt-hero__inner">
          <div className="xt-hero__copy">
            <h1 className="xt-h1">{t("Seu Xbox em mais telas.")}</h1>
            <p className="xt-lede">
              {t("Jogos compatíveis na nuvem no Android e no iPhone, e Remote Play do seu console no Android.")}
            </p>
            <StoreButtons />
            <p className="xt-fine">
              Android <span translate="no">v{apkMetadata.versionName}</span>
              {releaseDate ? t(", atualizado em {date}", { date: releaseDate }) : ""}
              {apkMetadata.apkSizeFormatted ? `, ${apkMetadata.apkSizeFormatted}` : ""}
            </p>
          </div>
        </div>
        <CertificateNotice />
      </section>

      <section className="xt-section" id="como-funciona" data-spy-section>
        <div className="xt-wrap">
          <h2 className="xt-h2" data-reveal>
            {t("Duas formas de jogar")}
          </h2>
          <div className="xt-two">
            <article data-reveal>
              <h3 className="xt-h3">Remote Play</h3>
              <p>
                {t("Transmita o jogo do seu próprio console Xbox para o celular ou a TV Box. É preciso ter um console compatível.")}
              </p>
            </article>
            <article data-reveal>
              <h3 className="xt-h3">{t("Jogos na nuvem")}</h3>
              <p>
                {t("Acesse títulos compatíveis oferecidos pelo serviço oficial da Microsoft. A disponibilidade depende da sua conta e da sua região.")}
              </p>
            </article>
          </div>
          <p className="xt-note" data-reveal>
            {t("O XTOYBOX não opera servidores próprios de cloud gaming.")}
          </p>
        </div>
      </section>

      <section className="xt-section" id="interface" data-spy-section>
        <div className="xt-wrap">
          <h2 className="xt-h2" data-reveal>
            {t("Interface")}
          </h2>
          <AndroidShowcase screens={galleryScreens} />
        </div>
      </section>

      <section className="xt-section xt-section--tight" id="recursos" data-spy-section>
        <div className="xt-wrap">
          <dl className="xt-kv" style={{ marginTop: 0 }}>
            <div data-reveal>
              <dt>{t("Plataforma")}</dt>
              <dd>{t("Android, iOS e TV Box com Android")}</dd>
            </div>
            <div data-reveal>
              <dt>{t("Controle")}</dt>
              <dd>{t("Toque ou controle")}</dd>
            </div>
            <div data-reveal>
              <dt>{t("Biblioteca")}</dt>
              <dd>{t("Sua biblioteca do console")}</dd>
            </div>
            <div data-reveal>
              <dt>{t("Verificação")}</dt>
              <dd>
                <a href={localPath("/seguranca-download")}>{t("Release pública com SHA-256")}</a>
              </dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="xt-section" id="ajuda" data-spy-section>
        <div className="xt-wrap">
          <h2 className="xt-h2" data-reveal>
            {t("Ajuda")}
          </h2>
          <div className="xt-faq">
            <details data-reveal>
              <summary>
                {t("É um serviço próprio de cloud gaming?")}
                <ChevronRight className="xt-i" />
              </summary>
              <p>
                {t("Não. O XTOYBOX organiza o acesso ao Remote Play e a experiências compatíveis disponibilizadas pela Microsoft.")}
              </p>
            </details>
            <details data-reveal>
              <summary>
                {t("Preciso de um console Xbox?")}
                <ChevronRight className="xt-i" />
              </summary>
              <p>{t("Para Remote Play, sim. Na nuvem, depende da sua conta, região e do serviço oficial.")}</p>
            </details>
            <details data-reveal>
              <summary>
                {t("Quais dispositivos?")}
                <ChevronRight className="xt-i" />
              </summary>
              <p>
                {t("O XTOYBOX funciona em celulares e tablets Android, TV Box com Android e iPhone (iOS). Não funciona diretamente em Smart TVs. O Remote Play está disponível no Android.")}
              </p>
            </details>
          </div>
        </div>
      </section>

      <section className="xt-section" id="contato">
        <div className="xt-wrap">
          <a className="xt-disc xt-card" href={DISCORD_URL} target="_blank" rel="noreferrer" data-reveal>
            <DiscordIcon className="xt-disc__logo" />
            <span>
              {t("Entrar no Discord")}
              <small>{t("Avisos de versões e dúvidas")}</small>
            </span>
            <ChevronRight className="xt-i" />
          </a>
        </div>
      </section>

      <div className="xt-wrap">
        <div className="xt-counter-mount" />
      </div>
    </SiteShell>
  );
}
