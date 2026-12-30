# Créditos e licenças

### XStreaming

O app Android do XTOYBOX é um trabalho derivado do [**XStreaming**](https://github.com/Geocld/XStreaming), criado por [Geocld](https://github.com/Geocld). O XStreaming é um cliente open source em React Native para Xbox Cloud Gaming e Remote Play.

Partes herdadas do XStreaming:

- autenticação (XAL/MSAL) e cadeia de tokens Microsoft e Xbox;
- API web do Xbox (perfil, consoles, conquistas, catálogo);
- sessões de xCloud e xHome, regiões, WebRTC/ICE e protocolo de dados;
- controles físicos, controles virtuais, HUD e configurações de streaming;
- a documentação técnica do protocolo (autenticação, Web API e stream).

Partes alteradas ou adicionadas pelo XTOYBOX: interface e navegação próprias, modo TV, biblioteca, perfil, conquistas, detalhes de jogos, "Meus jogos", tempo de nuvem, painel do streaming, toque nativo para o Fortnite, armazenamento seguro de tokens, remoção de telemetria herdada, correções de login e o fluxo de build e publicação.

O histórico do pacote Android e das integrações varia conforme a versão. Consulte as notas da versão instalada antes de atualizar.

O app iOS não deriva do XStreaming diretamente. Ele reaproveita, portada, a lógica de protocolo e de conta do app Android, e por isso também se apoia nesse trabalho.

**Licença.** O XTOYBOX foi criado em maio de 2026 a partir de versões do XStreaming publicadas sob a licença MIT, e o repositório do app Android mantém esse aviso de copyright. Em 08/10/2026 o XStreaming passou a ser distribuído sob a [AGPL-3.0](https://github.com/Geocld/XStreaming/blob/main/LICENSE). Código do XStreaming publicado a partir dessa data segue a AGPL-3.0, e qualquer trecho novo incorporado de lá precisa respeitar essa licença.

<details>
<summary>Aviso de licença MIT do XStreaming, mantido no app Android</summary>

```text
The MIT License (MIT)
Copyright (c) 2024 Geocld (lijiahao5372@gmail.com)

Permission is hereby granted, free of charge, to any person obtaining a copy of
this software and associated documentation files (the "Software"), to deal in
the Software without restriction, including without limitation the rights to
use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of
the Software, and to permit persons to whom the Software is furnished to do so,
subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS
FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR
COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER
IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN
CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
```

</details>

### Greenlight e xbox-xcloud-player

O XStreaming cita o [Greenlight](https://github.com/unknownskl/greenlight), de [UnknownSKL](https://github.com/unknownskl) (Jim Kroon), como inspiração. O Greenlight é construído sobre a biblioteca [xbox-xcloud-player](https://github.com/unknownskl/xbox-xcloud-player), do mesmo autor. Os dois são referências da implementação do protocolo de streaming do Xbox e usam a licença MIT (Greenlight: Copyright (c) 2019 UnknownSKL). Não são dependências diretas do XTOYBOX.

### Outros projetos

| Projeto | Uso | Licença |
| --- | --- | --- |
| [XtoyTouch](https://xtoybox.cloud/xtoytouch), por Alexandreios | Userscript de controles virtuais distribuído pelo site | MIT |

### Dependências

#### Apps (Android e iOS)

| Projeto | Uso | Licença |
| --- | --- | --- |
| [React Native](https://github.com/facebook/react-native) | Base dos dois apps | MIT |
| [react-native-webrtc](https://github.com/react-native-webrtc/react-native-webrtc) | Vídeo, áudio e canais de dados do streaming | MIT |
| [react-native-mmkv](https://github.com/mrousavy/react-native-mmkv) | Configurações e cache no Android | MIT |
| [React Navigation](https://github.com/react-navigation/react-navigation) | Navegação no Android | MIT |
| [React Native Paper](https://github.com/callstack/react-native-paper) | Componentes de interface no Android | MIT |
| [UI Kitten](https://github.com/akveo/react-native-ui-kitten) | Componentes de interface no Android | MIT |
| [sdp-transform](https://github.com/clux/sdp-transform) | Leitura e escrita de SDP | MIT |

#### Site

| Projeto | Uso | Licença |
| --- | --- | --- |
| [React](https://github.com/facebook/react) | Interface | MIT |
| [Vite](https://github.com/vitejs/vite) | Build | MIT |
| [Lucide](https://github.com/lucide-icons/lucide) | Ícones | ISC |
| [Vercel Speed Insights](https://github.com/vercel/speed-insights) | Métricas de desempenho | MIT |
| [Archivo](https://fonts.google.com/specimen/Archivo) | Tipografia | SIL OFL 1.1 |
| [Tailwind CSS](https://github.com/tailwindlabs/tailwindcss), [Radix UI](https://github.com/radix-ui/primitives), [shadcn/ui](https://github.com/shadcn-ui/ui), [TanStack](https://github.com/TanStack/router), [Embla Carousel](https://github.com/davidjerleke/embla-carousel), [Zod](https://github.com/colinhacks/zod), [React Hook Form](https://github.com/react-hook-form/react-hook-form) | Template inicial e versão anterior da página inicial | MIT |

Cada projeto mantém a própria licença e os próprios avisos de copyright. A lista completa de dependências do site está no `package.json`.

### Licença deste repositório

Este repositório ainda não inclui um arquivo `LICENSE`. Até que um seja adicionado, o código do site não é oferecido sob uma licença open source. Os componentes de terceiros listados acima continuam sob as licenças originais.
