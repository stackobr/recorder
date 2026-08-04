# Contribuindo

Obrigado pelo interesse em melhorar o Site Story Recorder.

## Ambiente

Voce precisa de Node.js 20 ou superior.

```bash
git clone https://github.com/SEU_USUARIO/site-story-recorder.git
cd site-story-recorder
npm install
```

O `npm install` baixa o Chromium do Playwright e o FFmpeg empacotado.

## Antes De Abrir Um Pull Request

```bash
npm run typecheck
npm run build
```

Teste a sua mudanca gravando pelo menos um site em cada modo:

```bash
npm run record -- --url https://example.com --mode desktop
npm run record -- --url https://example.com --mode mobile
```

E confirme que o resultado continua correto:

- O MP4 abre normalmente.
- A resolucao final e 1080 x 1920.
- O scroll esta suave.
- As cores originais do site foram preservadas.

## Estrutura Do Codigo

```text
src/
  cli.ts               ponto de entrada e fluxo principal
  cliOptions.ts        leitura e validacao dos argumentos
  types.ts             tipos e constantes compartilhadas
  recorder/
    browser.ts         abre o Chromium e configura o viewport
    scroll.ts          scroll suave com easing
    recordPage.ts      orquestra a gravacao de uma pagina
  video/
    ffmpeg.ts          execucao do FFmpeg e do FFprobe
    composeVertical.ts composicao do video 1080 x 1920
  utils/
    errors.ts          erros amigaveis
    logger.ts          saida no terminal
    paths.ts           pastas de saida e temporarias
    validateUrl.ts     validacao e normalizacao de URL
```

## Convencoes

- **Codigo em ingles, mensagens ao usuario em portugues.** Os nomes de funcoes e variaveis seguem o padrao do ecossistema; o que o usuario le no terminal e em portugues.
- **Somente ASCII nos arquivos de codigo.** Evita problemas de encoding entre sistemas.
- **Erros esperados usam `AppError`.** Assim o usuario ve uma mensagem clara com sugestao de solucao, em vez de um stack trace.
- **Codigo que roda no navegador vai como string.** Dentro de `page.evaluate`, funcoes nomeadas sao instrumentadas pelo bundler com o helper `__name`, que nao existe na pagina e quebra a execucao. Por isso esses trechos usam strings com funcoes anonimas.

## Regra De Produto Importante

Os videos gerados devem preservar a aparencia original do site do usuario. Nao adicione filtro, marca, dark mode forcado ou identidade visual do app sobre a gravacao. A identidade visual do projeto vale para o app, o site e a documentacao, nunca como filtro no video final.

## Reportando Problemas

Ao abrir uma issue, inclua:

- O comando completo que voce rodou.
- O site usado no teste, se for publico.
- O que voce esperava e o que aconteceu.
- Seu sistema operacional e a versao do Node.js.
