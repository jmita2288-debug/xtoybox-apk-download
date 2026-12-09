import { t, localPath, getLocale } from "@/lib/i18n";
import { useEffect, useState, type ComponentType, type ReactNode } from "react";
import {
  ChevronRight,
  CircleCheck,
  Copy,
  Database,
  Download,
  ExternalLink,
  FileCheck2,
  FileText,
  Fingerprint,
  Gamepad2,
  Globe,
  HardDrive,
  Info,
  KeyRound,
  Link2,
  Lock,
  Mail,
  Megaphone,
  Package,
  RefreshCw,
  Scale,
  ScanSearch,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Tag,
  TriangleAlert,
  UserRound,
  Users,
} from "lucide-react";
import { fallbackLatestMetadata } from "@/lib/apkMetadata";
import { usePageMetadata } from "@/lib/page-metadata";
import { DownloadButton } from "@/components/xt/DownloadButton";
import { PageHead, SUPPORT_EMAIL, SiteShell, type XtPage } from "@/components/xt/SiteChrome";

const RELEASE_PAGE = "https://github.com/jmita2288-debug/xtoybox-apk-download/releases/tag/xtoybox-latest";
const LEGAL_UPDATED = t("4 de dezembro de 2026");

type SecurityMetadata = {
  versionName?: string;
  apkUrl?: string;
  apkSizeFormatted?: string | null;
  apkSha256?: string | null;
  publishedAt?: string | null;
};

type IconType = ComponentType<{ className?: string }>;

/** Seção de documento: ícone, título e texto. O sumário da página é montado a partir destes blocos. */
function LegalCard({
  Icon,
  title,
  highlight = false,
  children,
}: {
  Icon: IconType;
  title: string;
  highlight?: boolean;
  children: ReactNode;
}) {
  return (
    <section className={`legal-card${highlight ? " legal-card--highlight" : ""}`}>
      <header className="legal-card__head">
        <span className="legal-card__ico" aria-hidden="true">
          <Icon className="xt-i" />
        </span>
        <h2>{title}</h2>
      </header>
      <div className="legal-card__body">{children}</div>
    </section>
  );
}

function LegalShell({
  page,
  title,
  intro,
  Icon,
  updated = LEGAL_UPDATED,
  children,
}: {
  page: XtPage;
  title: string;
  intro: string;
  Icon: IconType;
  updated?: string;
  children: ReactNode;
}) {
  const [tocItems, setTocItems] = useState<Array<{ id: string; title: string }>>([]);

  // O sumário é montado a partir das seções renderizadas, sem duplicar nenhum texto.
  useEffect(() => {
    const sections = Array.from(document.querySelectorAll<HTMLElement>(".xt-doc__body > .legal-card"));
    const items = sections.map((section, index) => {
      section.id = section.id || `secao-${index + 1}`;
      section.setAttribute("data-reveal", "");
      return { id: section.id, title: section.querySelector("h2")?.textContent?.trim() ?? t("Seção {index}", { index: index + 1 }) };
    });
    setTocItems(items);

    if (!("IntersectionObserver" in window)) return;
    const spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          document.querySelectorAll<HTMLElement>(".xt-toc a").forEach((link) => {
            if (link.dataset.target === entry.target.id) link.setAttribute("aria-current", "true");
            else link.removeAttribute("aria-current");
          });
        });
      },
      { rootMargin: "-20% 0px -70% 0px" },
    );
    sections.forEach((section) => spy.observe(section));
    return () => spy.disconnect();
  }, []);

  const goTo = (event: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    event.preventDefault();
    const details = event.currentTarget.closest("details");
    // Fecha o painel antes de rolar, para o destino não "fugir" quando a altura mudar.
    details?.removeAttribute("open");
    window.requestAnimationFrame(() => {
      document.getElementById(id)?.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      });
    });
  };

  const tocList = (
    <ol>
      {tocItems.map((item) => (
        <li key={item.id}>
          <a href={`#${item.id}`} data-target={item.id} onClick={(event) => goTo(event, item.id)}>
            {item.title}
          </a>
        </li>
      ))}
    </ol>
  );

  return (
    <SiteShell page={page}>
      <div className="xt-wrap xt-page">
        <PageHead
          title={title}
          lede={intro}
          Icon={Icon}
          meta={
            <span>
              <RefreshCw className="xt-i" aria-hidden="true" />
              {t("Atualizado em") + " "} {updated}
            </span>
          }
        />
        <div className="xt-doc">
          <details className="xt-tocm">
            <summary>
              {t("Nesta página")}
              <ChevronRight className="xt-i" />
            </summary>
            {tocList}
          </details>
          <nav className="xt-toc" aria-label={t("Nesta página")}>
            {tocList}
          </nav>
          <div className="xt-doc__body">{children}</div>
        </div>
      </div>
    </SiteShell>
  );
}

export function PrivacyPage() {
  usePageMetadata(
    t("Política de Privacidade — XTOYBOX"),
    t("Como os apps XTOYBOX para Android e iOS e o site tratam login Microsoft, tokens, dados da conta Xbox, curtidas, permissões e anúncios."),
    "/privacidade",
  );

  return (
    <LegalShell
      page="privacidade"
      Icon={Lock}
      title={t("Política de Privacidade")}
      intro={t("O que os apps acessam, o que fica no seu aparelho e o que o site recebe.")}
    >
      <LegalCard highlight Icon={ShieldCheck} title={t("Em resumo")}>
        <p>
          {t("Sua senha da Microsoft é digitada só nas páginas da Microsoft: o XTOYBOX não a recebe nem a guarda. Os tokens de acesso emitidos após o login ficam no armazenamento seguro do aparelho. Os apps não têm SDKs de análise, rastreamento ou anúncios, e o projeto não vende dados.")}
        </p>
      </LegalCard>

      <LegalCard Icon={Users} title={t("1. Abrangência")}>
        <p>
          {t("Esta política vale para o app XTOYBOX para Android (celular e TV Box), para o app XTOYBOX para iOS (iPhone) e para o site xtoybox.cloud.")}
        </p>
      </LegalCard>

      <LegalCard Icon={KeyRound} title={t("2. Login e tokens")}>
        <p>
          {t("O login acontece nos fluxos de autorização da Microsoft. Depois dele, o app recebe tokens de acesso (Microsoft, Xbox Live e streaming) e os usa para falar com os serviços do Xbox. Os tokens não são a sua senha, mas dão acesso à conta. Por isso ficam no armazenamento seguro do sistema: Android Keystore (criptografia AES-GCM) no Android e Keychain no iPhone. O app os remove quando você sai da conta.")}
        </p>
      </LegalCard>

      <LegalCard Icon={UserRound} title={t("3. Dados da conta Xbox")}>
        <p>
          {t("Conforme a tela usada, o app consulta nos serviços da Microsoft: Gamertag, nome de exibição, foto, Gamerscore e o identificador da conta (XUID); biblioteca, catálogo e conquistas; o saldo de tempo do Xbox Cloud Gaming; e, no Android, os consoles da conta para o Remote Play. Essas consultas vão do aparelho direto para a Microsoft, sem passar por servidores do XTOYBOX. A única exceção são as curtidas (item 5).")}
        </p>
      </LegalCard>

      <LegalCard Icon={Database} title={t("4. O que fica no aparelho")}>
        <p>
          {t("Preferências (vídeo, áudio, controles, tema e idioma), caches de jogos e consoles que deixam o app mais rápido, as imagens escolhidas para personalizar o perfil e os clipes que você gravar ficam no aparelho e não são enviados ao projeto. Limpar os dados do app ou desinstalá-lo remove as preferências e os caches.")}
        </p>
      </LegalCard>

      <LegalCard Icon={Globe} title={t("5. O que o app envia ao site XTOYBOX")}>
        <p>
          <strong>{t("Verificação de atualização.")}</strong> {" " + t("O app lê o arquivo público com a versão mais recente (latest.json no Android, latest-ios.json no iPhone). Nenhum dado da conta é enviado.")}
        </p>
        <p>
          <strong>{t("Curtidas.")}</strong> {" " + t("Ao abrir os detalhes de um jogo, o app consulta as curtidas dele; ao curtir, registra a sua. Para isso envia ao site o identificador do jogo e o XUID da conta. O site não guarda o XUID: guarda só um código derivado dele (HMAC com chave secreta), usado para contar uma curtida por conta, em um arquivo do repositório público do site no GitHub. Desfazer a curtida apaga esse código.")}
        </p>
      </LegalCard>

      <LegalCard Icon={Smartphone} title={t("6. Permissões")}>
        <p>
          {t("O microfone é usado só no chat de voz da partida, quando você o liga no painel do streaming; no iPhone, a entrada de áudio só é aberta nesse momento. Bluetooth (e USB, no Android) serve para controles físicos, e a rede para login e streaming. O Android também usa vibração e sensores em recursos de controle. Uma permissão declarada não significa coleta contínua de dados.")}
        </p>
      </LegalCard>

      <LegalCard Icon={Megaphone} title={t("7. Anúncios no site")}>
        <p>
          {t("Os anúncios existem só no site. O xtoybox.cloud carrega o Google AdSense e pode exibir um anúncio opcional antes do download Android (Google Ad Manager). O Google pode usar cookies e identificadores conforme as próprias regras e as suas escolhas de consentimento.")}
        </p>
        <div className="legal-inline-links">
          <a href={`https://policies.google.com/technologies/partner-sites?hl=${getLocale()}`} target="_blank" rel="noreferrer">
            {t("Como o Google usa dados") + " "} <ExternalLink className="xt-i" />
          </a>
          <a href="https://adssettings.google.com/" target="_blank" rel="noreferrer">
            {t("Preferências de anúncios") + " "} <ExternalLink className="xt-i" />
          </a>
        </div>
      </LegalCard>

      <LegalCard Icon={Download} title={t("8. Site e downloads")}>
        <p>
          {t("Navegar e baixar não exige conta. A hospedagem (Vercel) processa dados técnicos das requisições, como endereço IP e navegador, para entregar as páginas e proteger o serviço, e o site mede o desempenho das páginas com o Vercel Speed Insights. Os downloads são contados pelo GitHub em cada arquivo publicado; o site não registra quem baixou. A escolha de tema claro ou escuro e a preferência de idioma ficam salvas no seu navegador.")}
        </p>
        <a className="legal-text-link" href={localPath("/seguranca-download")}>
          <FileCheck2 className="xt-i" /> {" " + t("Conferir o APK oficial e o SHA-256")}
        </a>
      </LegalCard>

      <LegalCard Icon={Mail} title={t("9. Suporte")}>
        <p>
          {t("Se você relatar um problema por e-mail ou Discord, o que for enviado (apelido, modelo do aparelho, versão do app, descrição, imagens ou vídeos) é usado só para investigar o problema. Nunca envie senha, código de verificação ou token: o suporte não precisa deles.")}
        </p>
      </LegalCard>

      <LegalCard Icon={SlidersHorizontal} title={t("10. Retenção e contato")}>
        <p>
          {t("Dados no aparelho ficam até você sair da conta, limpar os dados ou desinstalar o app; curtidas ficam até você desfazê-las; mensagens de suporte podem ser apagadas a pedido. O que a Microsoft, o Google, o GitHub, a Vercel e o Discord tratam segue as políticas desses serviços. Se suspeitar de acesso indevido à conta Microsoft, revise as sessões e a segurança na própria conta Microsoft.")}
        </p>
        <a className="legal-contact" href={`mailto:${SUPPORT_EMAIL}`}>
          <Mail className="xt-i" /> {SUPPORT_EMAIL}
        </a>
      </LegalCard>
    </LegalShell>
  );
}

export function TermsPage() {
  usePageMetadata(
    t("Termos de Uso — XTOYBOX"),
    t("Condições de uso dos apps XTOYBOX para Android e iOS e do site: conta Microsoft, Remote Play, Xbox Cloud Gaming, instalação e atualizações."),
    "/termos",
  );

  return (
    <LegalShell
      page="termos"
      Icon={FileText}
      title={t("Termos de Uso")}
      intro={t("Regras para usar os apps e o site XTOYBOX.")}
    >
      <LegalCard highlight Icon={ShieldCheck} title={t("Em resumo")}>
        <p>
          {t("O XTOYBOX é gratuito e independente. Use com a sua própria conta, baixe só pelas fontes oficiais e lembre que o funcionamento depende dos serviços da Microsoft.")}
        </p>
      </LegalCard>

      <LegalCard Icon={Info} title={t("1. O que é o XTOYBOX")}>
        <p>
          {t("Um cliente para jogar pelo Xbox Cloud Gaming e pelo Remote Play do seu próprio console. No Android (celular e TV Box) estão disponíveis os dois modos; no iPhone, o Xbox Cloud Gaming. O XTOYBOX não opera servidores de jogos: a transmissão acontece entre o app e o seu console ou os servidores da Microsoft.")}
        </p>
      </LegalCard>

      <LegalCard Icon={Gamepad2} title={t("2. Conta e serviços de terceiros")}>
        <p>
          {t("É preciso uma conta Microsoft válida. Catálogo, filas, regiões, limites de sessão, tempo de nuvem e disponibilidade dos jogos são definidos pela Microsoft e variam por conta, plano e região; o Remote Play exige um console Xbox compatível na mesma conta. Os termos da Microsoft continuam valendo, assim como os do GitHub e do Discord, usados para distribuição e suporte.")}
        </p>
      </LegalCard>

      <LegalCard Icon={Package} title={t("3. Download e instalação")}>
        <p>
          {t("Baixe apenas pelo site oficial ou pela Release oficial no GitHub. No Android, o app é um arquivo APK instalado fora da Play Store; no iPhone, um arquivo IPA instalado fora da App Store. O site oferece só as versões atuais. Não instale arquivos enviados por terceiros como se fossem oficiais.")}
        </p>
        <a className="legal-text-link" href={localPath("/seguranca-download")}>
          <FileCheck2 className="xt-i" /> {" " + t("Ver como confirmar o APK oficial")}
        </a>
      </LegalCard>

      <LegalCard Icon={CircleCheck} title={t("4. Uso adequado")}>
        <p>
          {t("Use o XTOYBOX apenas com contas, consoles e jogos aos quais você tem acesso legítimo. Não o use para acessar contas ou serviços sem autorização, contornar mecanismos de segurança ou violar as regras dos serviços ou a lei.")}
        </p>
      </LegalCard>

      <LegalCard Icon={RefreshCw} title={t("5. Atualizações e garantia")}>
        <p>
          {t("O app é oferecido como está, sem garantia de funcionamento em todos os aparelhos, redes, controles ou jogos. Mudanças nos serviços da Microsoft ou nos sistemas Android e iOS podem desativar recursos temporariamente. Versões antigas podem deixar de funcionar e não recebem suporte.")}
        </p>
      </LegalCard>

      <LegalCard Icon={Lock} title={t("6. Privacidade")}>
        <p>{t("O tratamento de login, tokens, dados da conta e curtidas está descrito na Política de Privacidade.")}</p>
        <a className="legal-text-link" href={localPath("/privacidade")}>
          <ShieldCheck className="xt-i" /> {" " + t("Ler a Política de Privacidade")}
        </a>
      </LegalCard>

      <LegalCard Icon={Scale} title={t("7. Código aberto e marcas")}>
        <p>
          {t("O app Android deriva do projeto open source XStreaming (licença MIT), cujos créditos e avisos de licença são mantidos. O XTOYBOX é um projeto independente, sem vínculo, patrocínio ou aprovação da Microsoft ou do Xbox. Xbox, Microsoft e as demais marcas citadas pertencem aos seus donos.")}
        </p>
      </LegalCard>

      <LegalCard Icon={Mail} title={t("8. Contato")}>
        <p>{t("Dúvidas sobre estes termos, a privacidade ou o app podem ser enviadas pelo canal oficial.")}</p>
        <a className="legal-contact" href={`mailto:${SUPPORT_EMAIL}`}>
          <Mail className="xt-i" /> {SUPPORT_EMAIL}
        </a>
      </LegalCard>
    </LegalShell>
  );
}

export function DownloadSecurityPage() {
  const [metadata, setMetadata] = useState<SecurityMetadata | null>(null);
  const [metadataStatus, setMetadataStatus] = useState<"loading" | "done">("loading");
  const [copied, setCopied] = useState(false);

  usePageMetadata(
    t("Segurança do Download — XTOYBOX"),
    t("Confira a origem oficial, versão e SHA-256 do APK XTOYBOX para Android antes de instalar."),
    "/seguranca-download",
  );

  useEffect(() => {
    let active = true;
    fetch(`/api/apk-metadata?t=${Date.now()}`, { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (active && data) setMetadata(data as SecurityMetadata);
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setMetadataStatus("done");
      });

    return () => {
      active = false;
    };
  }, []);

  // Sem resposta da API, a versão vem do manifesto publicado (fallbackLatestMetadata). Tamanho e SHA-256 não têm
  // valor fixo no código: um hash de outra versão induziria a uma conferência errada.
  const version = metadata?.versionName || fallbackLatestMetadata.latestVersionName;
  const sha256 = metadata?.apkSha256 || null;
  const fileName = `XTOYBOX-v${version}.apk`;

  const copyHash = async () => {
    if (!sha256) return;
    try {
      await navigator.clipboard.writeText(sha256);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <SiteShell page="seguranca-download">
      <div className="xt-wrap xt-page">
        <PageHead
          Icon={ShieldCheck}
          title={t("Segurança do download")}
          lede={t("Informações para você confirmar a origem e a integridade do APK antes de instalar.")}
        />
        <div className="xt-sgrid xt-doc__body">
          <section className="legal-card legal-card--highlight legal-security-intro" style={{ gridArea: "hl" }} data-reveal>
            <header className="legal-card__head">
              <span className="legal-card__ico" aria-hidden="true">
                <Link2 className="xt-i" />
              </span>
              <h2>{t("Arquivo publicado na Release oficial")}</h2>
            </header>
            <div className="legal-card__body">
              <p>
                {t("O botão de download do site redireciona para o asset público da Release do projeto no GitHub. O site não reconstrói nem altera o APK durante esse redirecionamento.")}
              </p>
            </div>
          </section>

          <div className="xt-sbox xt-card" data-reveal>
            <p className="xt-kick">
              <CircleCheck className="xt-i" aria-hidden="true" />
              {t("Versão pública atual")}
            </p>
            <h2 className="xt-fn" translate="no">
              {fileName}
            </h2>
            <dl className="xt-meta">
              <div>
                <dt>
                  <Tag className="xt-i" aria-hidden="true" />
                  {t("Versão")}
                </dt>
                <dd>{version}</dd>
              </div>
              <div>
                <dt>
                  <HardDrive className="xt-i" aria-hidden="true" />
                  {t("Tamanho")}
                </dt>
                <dd>{metadata?.apkSizeFormatted || t("Indisponível")}</dd>
              </div>
              <div>
                <dt>
                  <Globe className="xt-i" aria-hidden="true" />
                  {t("Origem")}
                </dt>
                <dd>GitHub Release</dd>
              </div>
            </dl>

            <div className="xt-hash">
              <div>
                <small>
                  <Fingerprint className="xt-i" aria-hidden="true" />
                  SHA-256
                </small>
                <code>{sha256 ?? (metadataStatus === "loading" ? t("Carregando…") : t("Indisponível no momento"))}</code>
              </div>
              <button
                type="button"
                className="xt-btn xt-btn--secondary"
                data-state={copied ? "done" : undefined}
                onClick={copyHash}
                disabled={!sha256}
              >
                <span className="xt-btn__icon" aria-hidden="true">
                  <Copy className="xt-i-idle" />
                  <CircleCheck className="xt-i-done" />
                </span>
                <span>{copied ? t("Copiado") : t("Copiar")}</span>
              </button>
            </div>

            <p className="xt-help">
              {t("O SHA-256 funciona como uma impressão digital do arquivo. Se o valor calculado no APK que você recebeu for diferente do valor acima, não instale esse arquivo e faça o download novamente pela fonte oficial.")}
            </p>

            <div className="xt-btnrow">
              <DownloadButton href="/api/download">{t("Baixar APK oficial")}</DownloadButton>
              <a className="xt-btn xt-btn--secondary" href={RELEASE_PAGE} target="_blank" rel="noreferrer">
                <span>{t("Ver Release no GitHub")}</span>
                <ExternalLink className="xt-i" />
              </a>
            </div>
          </div>

          <section className="legal-card" style={{ gridArea: "ver" }} data-reveal>
            <header className="legal-card__head">
              <span className="legal-card__ico" aria-hidden="true">
                <ScanSearch className="xt-i" />
              </span>
              <h2>{t("Como verificar")}</h2>
            </header>
            <div className="legal-card__body">
              <p>
                {t("Usuários que desejarem uma conferência técnica podem calcular o SHA-256 do APK com um gerenciador de arquivos ou uma ferramenta de checksum compatível com o aparelho e comparar o resultado, caractere por caractere, com o valor publicado acima.")}
              </p>
            </div>
          </section>

          <section className="legal-card" style={{ gridArea: "fnd" }} data-reveal>
            <header className="legal-card__head">
              <span className="legal-card__ico" aria-hidden="true">
                <TriangleAlert className="xt-i" />
              </span>
              <h2>{t("Encontrou algo diferente?")}</h2>
            </header>
            <div className="legal-card__body">
              <p>{t("Não instale o arquivo e entre em contato com o projeto para que possamos verificar.")}</p>
              <a className="legal-contact" href={`mailto:${SUPPORT_EMAIL}`}>
                <Mail className="xt-i" /> {SUPPORT_EMAIL}
              </a>
            </div>
          </section>
        </div>
      </div>
    </SiteShell>
  );
}
