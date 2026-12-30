# Arquitetura do site

### Publicação e distribuição

```mermaid
flowchart LR
    subgraph apps["Repositórios dos apps"]
        A["App Android · GitHub Actions gera o APK"]
        I["App iOS · GitHub Actions gera o IPA"]
    end
    D["XTOYBOX Dashboard · (xtoybox-admin)"]
    subgraph repo["Este repositório"]
        R[("Release xtoybox-latest · .apk e .ipa")]
        LA["public/latest.json"]
        LI["public/latest-ios.json"]
        API["Funções /api · (Vercel)"]
        WEB["Site · xtoybox.cloud"]
    end
    N["Workflow notify-discord-update · e bot do Discord"]

    A -- artefato --> D
    I -- IPA --> D
    D -- envia o arquivo --> R
    D -- commit --> LA
    D -- commit --> LI
    LA --> API
    R -- download_count --> API
    API --> WEB
    LI --> WEB
    LA -. push na main .-> N
    LA --> S["Atualizar título e notas"]
    LI --> S
    S --> R
```

- Android e iOS são publicados pelo mesmo Dashboard. Cada plataforma tem o próprio manifesto e o próprio tipo de arquivo na Release.
- Este repositório não gera APK nem IPA. Os builds acontecem nos repositórios dos apps.
- O app Android verifica atualizações em `latest.json` (servido a partir de `public/`). O app iOS usa `latest-ios.json`.
- Quando `public/latest.json` muda na `main`, o workflow `notify-discord-update` se autentica por OIDC e avisa o bot do Discord. Mudanças no manifesto iOS não disparam esse workflow.

### Fluxo do download

1. Todos os botões Android do site apontam para `/api/download`.
2. Se `VITE_GAM_REWARDED_AD_UNIT_PATH` estiver configurada, o clique abre antes um anúncio recompensado opcional (Google Ad Manager). O usuário pode pular e baixar direto.
3. `/api/download` lê `public/latest.json`, valida plataforma, versão e extensão e responde com `302` para o asset na Release.
4. O GitHub registra o download no `download_count` do asset. Nenhum commit é criado.

Regras que mantêm as plataformas separadas (`api/_android-release.js` e `src/lib/apkMetadata.ts`):

- o fluxo Android só aceita `platform: "android"` ou manifesto sem `platform` (formato antigo);
- a versão precisa ser numérica (`2.2.1`). Sufixos como `2.2.1-test` são recusados;
- `apkUrl` precisa usar https e terminar em `.apk`. Se estiver ausente, o link `XTOYBOX-v<versão>.apk` é montado a partir da Release;
- arquivos `.ipa` nunca entram no tamanho do APK nem no contador.

### Tecnologias

| Camada | Tecnologia |
| --- | --- |
| Interface | React 19, TypeScript, CSS próprio (`xt-ui.css`, `xt-home.css`, `xt-pages.css`), ícones Lucide |
| Build | Vite 7 (`vite.config.vercel.ts`) |
| Roteamento | Por `pathname`, em `src/vercel-entry.tsx` |
| Funções | Vercel Functions em Node.js (`api/`) |
| Hospedagem | Vercel, com Speed Insights |
| Dados | GitHub Releases e API do GitHub. Não há banco de dados. As curtidas por jogo ficam em arquivos JSON na branch `data/game-likes` |
| Publicidade | Google AdSense no site e anúncio recompensado opcional antes do download. O app não usa esse código |
| Fonte | Archivo (Google Fonts) |

O `package.json` também lista Tailwind CSS, Radix UI, componentes shadcn/ui, TanStack Start/Router/Query, Embla Carousel, Zod e React Hook Form. Eles vêm do template inicial e da versão anterior da página inicial (`src/routes/index.tsx`), mas não fazem parte do bundle de produção.

### Versões antigas e neve

- O site mostra só as versões atuais (Android e iOS). Os APKs e IPAs antigos continuam na Release `xtoybox-latest` e os links `/downloads/XTOYBOX-v<versão>.apk` continuam redirecionando (`vercel.json`); nada foi apagado.
- De 1º de dezembro a 6 de janeiro, `src/components/xt/Snowfall.tsx` desenha uma neve discreta em um `<canvas>` fixo, sem `pointer-events`, abaixo do cabeçalho e dos menus. Começa depois do carregamento, pausa com a aba em segundo plano e fica desligada com "reduzir movimento" ou economia de dados.

### Páginas

| Rota | Arquivo | Conteúdo |
| --- | --- | --- |
| `/` | `src/routes/index-refined.tsx` | Apresentação, botões Android e iOS, contador de downloads |
| `/downloads` | `src/routes/downloads-page.tsx` | Versão atual, tamanho, notas da versão e versões anteriores |
| `/xtoytouch` | `src/routes/xtoytouch.tsx` | Apresentação e instalação do XtoyTouch |
| `/seguranca-download` | `src/routes/legal-pages.tsx` | Origem, tamanho e SHA-256 do APK atual |
| `/privacidade` | `src/routes/legal-pages.tsx` | Política de privacidade do app e do site |
| `/termos` | `src/routes/legal-pages.tsx` | Termos de uso |

No build, `scripts/generate-route-html.mjs` gera o HTML de entrada de cada página acima a partir do `index.html` criado pelo Vite:

- **Metadados da rota:** título, descrição, canonical e as tags `og:`/`twitter:`. Os textos precisam acompanhar os de `usePageMetadata` e `xtoytouch.tsx`.
- **Conteúdo em HTML puro dentro de `#root`:** o mesmo texto da página, com as versões publicadas e os links oficiais de download (APK e IPA), para navegadores e robôs que não executam JavaScript. O `index.html` marca `<html class="xt-js">` antes de ler o corpo, então o bloco fica oculto com JavaScript ativo, e o React o substitui ao montar. O layout não muda.
- **Dados da versão publicada**, lidos de `public/latest.json` e `public/latest-ios.json`: JSON-LD `SoftwareApplication` (Android e iOS) na home e em `/downloads`; o bloco `<script id="xt-release-data">`, usado por `src/lib/releaseSnapshot.ts` para que a primeira renderização já mostre a versão atual; e o `<lastmod>` do `sitemap.xml` em `/`, `/downloads` e `/seguranca-download`.

Scripts (inclusive AdSense e Ad Manager), CSS e botões de download não mudam. Erros no modelo HTML interrompem o build; manifesto ausente ou inválido só omite os dados daquela plataforma.

### API

| Rota | Métodos | Descrição |
| --- | --- | --- |
| `/api/download` | GET, HEAD | Redireciona (`302`) para o APK de `public/latest.json`. Envia os cabeçalhos `X-XTOYBOX-Platform` e `X-XTOYBOX-Version`, sem cache |
| `/api/download-ios` | GET, HEAD | Redireciona (`302`) para o IPA de `public/latest-ios.json` (https em `github.com`, terminado em `.ipa`). Mesmos cabeçalhos, sem cache; `404` se não houver versão iOS publicada |
| `/api/apk-metadata` | GET, HEAD | Versão, notas, data, tamanho, SHA-256 (campo `digest` do asset) e total de downloads do Android (`downloadsTotal`). Também traz `iosDownloadsTotal`, `allPlatformsDownloadsTotal` e o bloco `ios` (versão, tamanho, SHA-256 e downloads do IPA atual); sem leitura da Release, os campos iOS vêm `null` |
| `/api/download-badge` | GET | JSON no formato *endpoint* do Shields.io, para o contador Android |
| `/api/game-likes` | GET, POST | Curtidas por jogo. GET `?gameId=` retorna a contagem. POST `{ gameId, userId, action }` com `action` igual a `status` ou `toggle`. O ID do usuário é guardado só como HMAC |
| `/api/xtoytouch` | GET | Userscript XtoyTouch gerado da fonte remota. `?mode=meta` retorna só o cabeçalho |

Arquivos com `_` no início, como `api/_android-release.js`, não viram rota.

### Variáveis de ambiente

| Variável | Onde | Função |
| --- | --- | --- |
| `GITHUB_STATS_TOKEN` | `api/apk-metadata.js` | Leitura autenticada da Release. Opcional: se faltar ou for recusado, a leitura é feita sem autenticação. Também aceita `GH_TOKEN` e `SITE_REPO_TOKEN` |
| `SITE_REPO_TOKEN` | `api/game-likes.js` | Leitura e escrita na branch `data/game-likes`. Sem ele, o endpoint responde `503`. Também aceita `GITHUB_STATS_TOKEN` e `GH_TOKEN` |
| `XTOYBOX_LIKES_SECRET` | `api/game-likes.js` | Chave do HMAC que anonimiza o ID do usuário. Se faltar, usa o token |
| `SITE_URL` | `api/download-badge.js` | Origem usada quando a requisição não informa o host |
| `VITE_GAM_REWARDED_AD_UNIT_PATH` | `src/components/DownloadAdGate.tsx` | Ativa o anúncio recompensado opcional. Vazia, o download é direto |

Nenhum desses tokens é usado para criar commits a cada download.

### Manifestos de versão

`public/latest.json` (Android), gravado pelo Dashboard. A raiz do repositório também tem um `latest.json` com os mesmos dados de versão, atualizado nas publicações.

| Campo | Exemplo | Regra |
| --- | --- | --- |
| `platform` | `"android"` | Ausente = Android (formato antigo) |
| `latestVersionName` | `"2.2.1"` | Somente números |
| `latestVersionCode` | `20201` | |
| `apkUrl` | `.../releases/download/xtoybox-latest/XTOYBOX-v2.2.1.apk` | https e terminado em `.apk` |
| `releaseTitle`, `releaseNotes[]` | | Exibidos em `/downloads` |
| `publishedAt` | `"2026-12-03"` | |
| `releaseChannel`, `testRelease` | `"public"`, `false` | |

`public/latest-ios.json` (iOS) usa `platform: "ios"`, `latestVersionName`, `latestVersionCode` (opcional), `ipaUrl` (https em `github.com`), `releaseTitle`, `releaseNotes[]` e `publishedAt`. O fluxo Android nunca lê esse arquivo.

O link curto `/downloads/XTOYBOX-v<versão>.apk` redireciona para o asset de mesmo nome na Release `xtoybox-latest`, para qualquer versão que ainda esteja lá.
