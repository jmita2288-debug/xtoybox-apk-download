# Contribuir com o site

O site usa React, TypeScript e Vite. Veja a [arquitetura](docs/arquitetura.md) para localizar uma rota ou função da API. O código dos aplicativos Android e iOS fica em outros repositórios.

## Ambiente local

Com Node.js 22.12 ou mais recente, execute na raiz do projeto

```sh
npm ci
npm run dev
```

Para testar o XtoyTouch, execute `node scripts/build-xtoytouch.mjs` antes de abrir a página. Para as funções da API, use `vercel dev`. Mantenha credenciais fora do Git.

## Antes de abrir um pull request

```sh
npm run build:site
npm test
```

O primeiro comando gera o XtoyTouch, compila o site e cria as páginas localizadas em `dist/`. Os testes conferem o aviso de atualização e os idiomas dessas páginas.

- Descreva o problema, o resultado esperado e como reproduzi-lo.
- Para mudanças na interface, inclua capturas no celular e no desktop. Confira os temas claro e escuro.
- Para downloads, confira as duas plataformas. Os manifestos em `public/` são atualizados pelo painel de publicação.
- Remova dados de conta das capturas e dos logs. Veja [como relatar uma vulnerabilidade](SECURITY.md).

O código do site ainda não tem uma licença de código aberto. Consulte os [créditos e termos](docs/creditos.md).
