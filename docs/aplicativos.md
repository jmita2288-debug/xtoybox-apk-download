# Aplicativos e controles

Este guia documenta o Android 2.1.0 e o iOS 1.2.4. Para mudanças posteriores, consulte as [notas das versões publicadas](https://xtoybox.cloud/downloads).

## Plataformas e compatibilidade

| Plataforma | Requisito mínimo | Pacote | Observações |
| --- | --- | --- | --- |
| Android (celular e tablet) | Android 8.0 (API 26) | APK `com.xstreaming` | `compileSdk` 37, `targetSdk` 36 |
| Android TV e TV Box | Android 8.0 (API 26) | Mesmo APK | Interface de TV quando o aparelho é identificado como TV ou pela opção nas configurações |
| iPhone | iOS 15.1 | IPA não assinado | Build com o SDK do iOS 26. A barra com efeito Liquid Glass só aparece no iOS 26 ou superior |
| Navegador (XtoyTouch) | Gerenciador de userscripts | `XtoyTouch.user.js` | Funciona em `xbox.com/play` |

Requisitos de conta, comuns a todas as plataformas:

- **Remote Play:** um console Xbox One ou Series X|S com o Remote Play ativado, na mesma conta.
- **Nuvem:** uma conta com acesso ao Xbox Cloud Gaming. A disponibilidade de cada jogo depende da conta, do plano e da região.

## Recursos

| Recurso | Android 2.1.0 | iOS 1.2.4 |
| --- | :---: | :---: |
| Xbox Cloud Gaming | ✓ | ✓ |
| Remote Play do próprio console | ✓ | Planejado |
| Login com conta Microsoft | ✓ (XAL, MSAL como alternativa) | ✓ |
| Biblioteca, "Meus jogos" e detalhes do jogo | ✓ | ✓ |
| Perfil e conquistas | ✓ | ✓ |
| Fila de espera do xCloud | ✓ | ✓ |
| Tempo de nuvem restante (conta e sessão) | ✓ | ✓ |
| Painel do streaming em abas (Jogo, Imagem, Sessão) | ✓ | ✓ |
| Fortnite na versão mobile, com o toque do próprio jogo | ✓ | ✓ |
| Controle virtual na tela | ✓ (com editor de layout) | ✓ |
| Controle físico | ✓ Bluetooth e USB | ✓ Bluetooth |
| Microfone | ✓ | ✓ |
| Gravação de clipes (vídeo, áudio do jogo e microfone) | ✓ | ✓ |
| Teclado e mouse | Em testes | — |
| Interface para TV | ✓ | — |
| Aviso de nova versão | ✓ | ✓ |
| Armazenamento dos tokens | Android Keystore (AES/GCM) | Keychain |

## Como o streaming funciona

O XTOYBOX tem dois modos de jogo, e os dois usam a mesma base técnica:

- **Remote Play (xHome):** a imagem vem do console Xbox do usuário. O app lista os consoles da conta e abre uma sessão com o console escolhido.
- **Xbox Cloud Gaming (xCloud):** a imagem vem de um servidor da Microsoft. O app escolhe a região a partir das ofertas liberadas para a conta e, se não houver servidor livre, acompanha a fila de espera.

### Autenticação

1. O usuário entra com a conta Microsoft nas páginas de autorização da Microsoft. O app não guarda a senha nem a envia a servidores do projeto. No Android, o login principal usa o fluxo XAL, com o MSAL como alternativa.
2. Os tokens da Microsoft viram tokens do Xbox Live (usuário e XSTS). Com eles, o app consulta perfil, biblioteca, conquistas e consoles.
3. Para jogar, o app obtém o token do serviço de streaming (`gsToken`) da oferta correspondente: xHome para Remote Play ou xCloud para a nuvem.
4. Os tokens ficam no aparelho: Android Keystore (AES/GCM) no Android desde a 1.1.15, Keychain no iOS.

### Sessão

```mermaid
sequenceDiagram
    autonumber
    participant App as App XTOYBOX
    participant XBL as Contas Microsoft e Xbox Live
    participant GS as Serviço de streaming (gssv)
    participant Host as Console ou servidor xCloud

    App->>XBL: Login e troca de tokens
    XBL-->>App: Tokens Xbox (XSTS) e gsToken
    App->>GS: POST /v5/sessions/.../play
    Note over App,GS: home = Remote Play · cloud = Xbox Cloud Gaming
    loop Até a sessão ficar pronta
        App->>GS: GET .../state
        GS-->>App: Provisioning, WaitingForResources (fila) ou Provisioned
    end
    App->>GS: POST .../sdp (oferta WebRTC)
    GS-->>App: Resposta SDP
    App->>GS: POST .../ice (candidatos ICE)
    GS-->>App: Candidatos remotos
    App->>Host: Conexão WebRTC
    Host-->>App: Vídeo e áudio
    App->>Host: Canais de dados (input, control, message, chat)
    App->>GS: DELETE da sessão ao sair
```

- **Vídeo e áudio** chegam por WebRTC (`react-native-webrtc` nos dois apps). O Android tem dois motores de exibição, um nativo e outro baseado em WebView.
- **Controles** são enviados pelo canal `input`, tanto do controle físico quanto do controle virtual.
- **Toque nativo:** em jogos que aceitam toque (como o Fortnite), o app informa a entrada de toque, envia os toques diretamente ao jogo e não anuncia um controle até que um controle seja usado. Assim o jogo abre a interface de celular e desenha os próprios botões.
- **Microfone** usa o canal de chat (Opus). No iOS, a entrada de áudio só é aberta quando o microfone é ligado no painel.
- **Fila:** enquanto a sessão está em `WaitingForResources`, o app consulta a estimativa de espera do Xbox e mostra o tempo na tela de carregamento.

A documentação detalhada do protocolo herdada do XStreaming (autenticação, Web API e stream) acompanha o repositório do app Android.

## XTOYBOX para iOS

O app iOS não é uma cópia do Android. É um projeto React Native separado, com telas próprias para iPhone e um núcleo que reaproveita apenas a lógica de protocolo e de conta que não depende de plataforma.

| Camada | Conteúdo |
| --- | --- |
| `src/core/` | Autenticação, tokens, API do Xbox, sessão de streaming, pacotes de controle e toque |
| `src/platform/ios/` | Implementações específicas: Keychain, GameController, áudio, motor de streaming |
| `src/app/` | Telas do iPhone: início, biblioteca, detalhes, perfil, ajustes, streaming |

O que foi portado do Android: modelos de token, fluxo de login, API de sessões do xCloud, API web (perfil, consoles) e os canais e pacotes do WebRTC. O que ficou de fora: módulos nativos do Android, rotas de TV e o layout das telas Android.

**Tecnologias:** React Native 0.86, React 19.2, `react-native-webrtc` 124.0.8, Keychain para dados sensíveis e o framework GameController da Apple para controles físicos.

### Particularidades do app iOS

Na 1.2.4: gravação de clipes com a captura nativa do streaming, AMD FSR para nitidez da imagem, botões do painel do streaming reposicionáveis e personalização do perfil com GIFs, ícones e banners. Recursos que vêm da 1.1.3:

- **Contas sem Game Pass:** quando o Xbox recusa a oferta `xgpuweb`, o app consulta as ofertas liberadas para a conta. Assim, contas no modo gratuito com anúncios ou com horas de Cloud Playtime também entram.
- **Erros de login legíveis:** códigos do Xbox como conta sem perfil ou país sem suporte aparecem com explicação e um botão para resolver no site da Xbox.
- **Fortnite:** seletor de versão Mobile ou Windows nos detalhes do jogo, salvo por jogo.
- **Microfone:** só pede permissão quando é ligado. Com ele desligado, o indicador laranja do iPhone não aparece e o som do jogo entra na gravação de tela.
- **Biblioteca:** a última lista da conta aparece ao abrir o app e é substituída pela lista ao vivo. Há também a categoria de jogos gratuitos.
- **Tempo de nuvem:** saldo da conta (horas do plano e horas compradas) e tempo da sessão, ambos informados pelo próprio Xbox.

### Build e instalação

1. O IPA é gerado por GitHub Actions em macOS com Xcode 26, sem assinatura (`CODE_SIGNING_ALLOWED=NO`).
2. A publicação é feita pelo XTOYBOX Dashboard, que envia `XTOYBOX-v<versão>.ipa` para a Release `xtoybox-latest` e grava `public/latest-ios.json`.
3. O botão iOS do site lê esse manifesto. Se ele não estiver disponível, procura o `.ipa` mais recente na Release. Se não encontrar nenhum, mostra "Em breve".
4. A instalação é lateral, com uma ferramenta como o SideStore. Com uma Apple ID gratuita, a assinatura feita pela ferramenta expira em 7 dias e o app precisa ser renovado.

**Aviso de atualização:** o app consulta `xtoybox.cloud/latest-ios.json` e a cópia no GitHub, no máximo a cada 6 horas e nunca durante uma partida. Os botões são Baixar, Ignorar esta versão e Depois.

## XtoyTouch

XtoyTouch é um userscript que adiciona controles virtuais ao Xbox Cloud Gaming no navegador (`xbox.com/play`). Ele traz HUDs por jogo, um editor para mover e redimensionar os controles na área de jogo e um painel de ajustes acessível durante a sessão. É escrito por Alexandreios e distribuído sob a licença MIT.

### Instalação

1. Instale um gerenciador de userscripts, como Tampermonkey, Violentmonkey ou Userscripts.
2. Abra [`xtoybox.cloud/xtoytouch/XtoyTouch.user.js`](https://xtoybox.cloud/xtoytouch/XtoyTouch.user.js) e confirme a instalação.
3. Acesse o Xbox Cloud Gaming pelo navegador.

**Atualização:** o cabeçalho do script aponta `@updateURL` para `XtoyTouch.meta.js` e `@downloadURL` para `XtoyTouch.user.js`, ambos em `xtoybox.cloud/xtoytouch/`. Gerenciadores compatíveis detectam versões novas sozinhos.

**Como é publicado:** a fonte fica em `scripts/xtoytouch-source/`, compactada (gzip + base64) e dividida em partes. No build, `scripts/build-xtoytouch.mjs` remonta o arquivo, fixa o `@namespace` oficial e gera `public/xtoytouch/XtoyTouch.user.js` e `XtoyTouch.meta.js`. A rota `/api/xtoytouch` é uma alternativa que lê a fonte do repositório `Alexandre0062/touchx` e injeta os mesmos campos de atualização.
