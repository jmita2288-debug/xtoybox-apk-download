<p align="center">
  <img src="public/favicon.png" width="84" alt="Ícone do XTOYBOX" />
</p>
<h1 align="center">XTOYBOX</h1>
<p align="center">
  <a href="https://xtoybox.cloud">Site oficial</a> ·
  <a href="#downloads">Downloads</a> ·
  <a href="#o-app-em-uso">Demonstração</a> ·
  <a href="#desenvolvimento">Desenvolvimento</a> ·
  <a href="https://discord.gg/abh27Dwktt">Discord</a>
</p>

O **XTOYBOX** permite jogar pelo Xbox Cloud Gaming no Android e no iPhone. No Android, o Remote Play também transmite jogos do seu próprio console.

Este repositório reúne o site [xtoybox.cloud](https://xtoybox.cloud), as APIs de download e as versões publicadas dos aplicativos. O código dos apps fica em repositórios separados.

## Downloads

| Plataforma | Versão publicada | Arquivo |
| --- | --- | --- |
| Android | <img alt="Versão Android" src="https://img.shields.io/badge/dynamic/json?style=flat-square&label=android&labelColor=111111&color=64a827&logo=android&logoColor=white&prefix=v&query=%24.latestVersionName&url=https%3A%2F%2Fraw.githubusercontent.com%2Fjmita2288-debug%2Fxtoybox-apk-download%2Fmain%2Fpublic%2Flatest.json" /> | [Baixar APK](https://xtoybox.cloud/api/download) |
| iPhone | <img alt="Versão iOS" src="https://img.shields.io/badge/dynamic/json?style=flat-square&label=ios&labelColor=111111&color=3a3a3c&logo=apple&logoColor=white&prefix=v&query=%24.latestVersionName&url=https%3A%2F%2Fraw.githubusercontent.com%2Fjmita2288-debug%2Fxtoybox-apk-download%2Fmain%2Fpublic%2Flatest-ios.json" /> | [Baixar IPA](https://xtoybox.cloud/api/download-ios) |

[![Downloads acumulados de Android e iOS](https://img.shields.io/badge/dynamic/json?style=flat-square&label=downloads%20%C2%B7%20Android%20%2B%20iOS&labelColor=24292f&color=42813b&query=%24.allPlatformsDownloadsTotal&url=https%3A%2F%2Fxtoybox.cloud%2Fapi%2Fapk-metadata)](https://xtoybox.cloud/downloads)

O IPA requer assinatura para instalação. Confira o [SHA-256 do APK](https://xtoybox.cloud/seguranca-download) antes de instalar. As [notas de atualização e versões anteriores](https://github.com/jmita2288-debug/xtoybox-apk-download/releases/tag/xtoybox-latest) ficam no GitHub.

## O app em uso

<p align="center">
  <a href="docs/media/inicio.jpg"><img width="23%" alt="Início e jogos recentes" src="docs/media/inicio.jpg" /></a>
  <a href="docs/media/biblioteca.jpg"><img width="23%" alt="Biblioteca de jogos" src="docs/media/biblioteca.jpg" /></a>
  <a href="docs/media/configuracoes.jpg"><img width="23%" alt="Configurações de transmissão" src="docs/media/configuracoes.jpg" /></a>
  <a href="docs/media/teclado.jpg"><img width="23%" alt="Mapeamento de teclado e mouse" src="docs/media/teclado.jpg" /></a>
</p>

**Toque nativo no Fortnite** · A sessão usa os botões do próprio jogo. Abra a prévia para ver o movimento, a câmera e a troca de itens.

[![Partida de Fortnite com os controles de toque na tela](docs/media/toque-nativo.jpg)](https://raw.githubusercontent.com/jmita2288-debug/xtoybox-apk-download/main/docs/media/toque-nativo.mp4)

[Assistir ao vídeo ou baixar o MP4](https://raw.githubusercontent.com/jmita2288-debug/xtoybox-apk-download/main/docs/media/toque-nativo.mp4) · 21,5 s · 4 MB

## Desenvolvimento

Use Node.js 22.12 ou superior e npm.

```sh
git clone https://github.com/jmita2288-debug/xtoybox-apk-download.git
cd xtoybox-apk-download
npm ci
npm run dev
```

O Vite inicia a interface. Para testar as funções em `api/`, use `vercel dev`.

| Quero entender | Por onde começar |
| --- | --- |
| Interface e rotas | [Entrada do React](src/vercel-entry.tsx) · [Arquitetura](docs/arquitetura.md) |
| Publicação dos apps | [Android](public/latest.json) · [iOS](public/latest-ios.json) · [Sincronização das releases](.github/workflows/sync-release.yml) |
| Contagem de downloads | [API](api/apk-metadata.js) · [Método e histórico](docs/downloads.md) |
| Streaming e controles | [Guia dos apps](docs/aplicativos.md) · [XtoyTouch para navegador](https://xtoybox.cloud/xtoytouch) |
| Testes e contribuições | [Guia para contribuir](CONTRIBUTING.md) · [Relatar falha de segurança](SECURITY.md) |

## Comunidade e créditos

Para suporte aos apps, use o [Discord](https://discord.gg/abh27Dwktt). Para problemas do site, [abra uma issue](https://github.com/jmita2288-debug/xtoybox-apk-download/issues/new/choose).

O app Android deriva do [XStreaming](https://github.com/Geocld/XStreaming). Consulte os [créditos e as licenças](docs/creditos.md) para ver as atribuições e os termos de cada componente.

O XTOYBOX é um projeto independente. Não tem vínculo, parceria, aprovação ou patrocínio da Microsoft, do Xbox, do Xbox Cloud Gaming ou do Game Pass. Todos os nomes, marcas e serviços citados pertencem aos respectivos proprietários.
