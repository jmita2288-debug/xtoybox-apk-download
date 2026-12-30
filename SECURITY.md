# Segurança

Para comunicar uma vulnerabilidade do site, dos aplicativos ou dos arquivos de instalação, escreva em particular para [Alexadre069@proton.me](mailto:Alexadre069@proton.me).

Inclua a versão, a plataforma, a página afetada, o impacto observado e os passos para reproduzir o problema. Oculte dados pessoais, tokens, cookies e códigos de login. Evite publicar detalhes sensíveis em issues.

## Verificar o APK

Abra a [página de verificação](https://xtoybox.cloud/seguranca-download) e compare a versão, o tamanho e o SHA-256 com o arquivo baixado. Substitua `arquivo.apk` pelo nome do seu arquivo.

| Sistema | Comando |
| --- | --- |
| Linux | `sha256sum arquivo.apk` |
| macOS | `shasum -a 256 arquivo.apk` |
| Windows PowerShell | `Get-FileHash .\arquivo.apk -Algorithm SHA256` |

Se os valores forem diferentes, interrompa a instalação e confira a [release oficial](https://github.com/jmita2288-debug/xtoybox-apk-download/releases).
