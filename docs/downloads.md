# Como contamos os downloads

O [total público](https://xtoybox.cloud/api/apk-metadata) usa o campo `allPlatformsDownloadsTotal`. Ele soma os downloads de arquivos das duas plataformas. Uma mesma pessoa pode baixar várias vezes.

- **Android** · A [regra do contador](../api/_android-release.js) soma a base histórica de 25.852 aos downloads de APKs desde a versão 1.1.16, com os ajustes de arquivos arquivados.
- **iOS** · O [contador de IPA](../api/_ios-release.js) soma os downloads dos arquivos iOS da release.
- **Indisponibilidade** · Quando o GitHub não retorna os dados da release, a API informa o total combinado como `null`. O badge do README pode demorar a atualizar por causa do cache.

## Histórico do contador (maio a setembro de 2026)

Entre 14/05 e 16/08/2026, cada download gerava um commit em `public/download-stats.json`. O arquivo foi alterado em 22.789 commits, e o gráfico abaixo foi reconstruído a partir deles (último valor de cada dia). Depois de 16/08 a contagem passou para os assets da Release, e em 07/09/2026 o total foi consolidado em 25.852, que hoje é a base histórica.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./downloads-history-dark.svg" />
  <img src="./downloads-history.svg" alt="Gráfico de downloads acumulados do APK Android entre maio e setembro de 2026" width="100%" />
</picture>

- O maior salto diário foi em 19/06/2026 (+2.272), logo depois de a 1.1.13 chegar ao site.
- Não há registros entre 14 e 16/06 nem entre 18 e 29/07. Nesses intervalos o contador não gravou commits.
- Os dados diários estão em [`docs/data/downloads-history.csv`](./data/downloads-history.csv).

## Downloads por versão até setembro de 2026

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./downloads-by-version-dark.svg" />
  <img src="./downloads-by-version.svg" alt="Gráfico de barras com downloads por versão do APK" width="100%" />
</picture>

<details>
<summary>Tabela com os valores</summary>

| Versão | Downloads | Participação |
| --- | ---: | ---: |
| 1.0.8 | 399 | 1,5% |
| 1.0.12 | 392 | 1,5% |
| 1.0.13 | 188 | 0,7% |
| 1.1.13 | 7.025 | 27,2% |
| 1.1.14 | 12.177 | 47,1% |
| 1.1.15 | 2.606 | 10,1% |
| 1.1.16 | 552 | 2,1% |
| Sem divisão por versão | 2.513 | 9,7% |
| **Total consolidado** | **25.852** | **100%** |

Fonte: `public/download-stats.json` (snapshot de 07/09/2026). A linha "sem divisão por versão" é a diferença entre o total e a soma das versões. Corresponde ao período em que a contagem já usava os assets da Release e o arquivo não registrava a versão. Downloads posteriores a 07/09/2026 estão apenas no total ao vivo.

</details>
