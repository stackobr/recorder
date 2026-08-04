# Contribuindo

Obrigado pelo interesse em melhorar o Site Story Recorder.

## Ambiente

Voce precisa de Node.js 20 ou superior.

```bash
git clone https://github.com/stackobr/recorder.git
cd recorder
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
  cli.ts               entrada da linha de comando
  cliOptions.ts        leitura dos argumentos do terminal
  options.ts           validacao das opcoes, compartilhada
  record.ts            fluxo principal de gravacao
  progress.ts          relato de progresso para a CLI e a interface
  types.ts             tipos e constantes compartilhadas
  desktop/
    main.ts            processo principal do Electron, janela e IPC
    preload.cjs        ponte segura entre interface e sistema
    ui/                interface: HTML, CSS e renderer
  recorder/
    browser.ts         abre o Chromium e configura o viewport
    recordPage.ts      preparo da pagina e orquestracao da gravacao
    frameCapture.ts    captura via screencast do Chrome
    scroll.ts          medicao da altura e duracao do scroll
  video/
    ffmpeg.ts          execucao do FFmpeg e do FFprobe
    composeVertical.ts composicao do video 1080 x 1920
  utils/
    errors.ts          erros amigaveis
    logger.ts          saida no terminal
    paths.ts           pastas de saida e temporarias
    runtimePaths.ts    caminhos dos binarios no app empacotado
    validateUrl.ts     validacao e normalizacao de URL
```

## Convencoes

- **Codigo em ingles, mensagens ao usuario em portugues.** Os nomes de funcoes e variaveis seguem o padrao do ecossistema; o que o usuario le no terminal e em portugues.
- **Somente ASCII nos arquivos de codigo.** Evita problemas de encoding entre sistemas.
- **Erros esperados usam `AppError`.** Assim o usuario ve uma mensagem clara com sugestao de solucao, em vez de um stack trace.
- **Codigo que roda no navegador vai como string.** Dentro de `page.evaluate`, funcoes nomeadas sao instrumentadas pelo bundler com o helper `__name`, que nao existe na pagina e quebra a execucao. Por isso esses trechos usam strings com funcoes anonimas.

## Decisoes Tecnicas Nao Obvias

Estes pontos custaram tempo para descobrir. Mexer neles sem saber o motivo
quebra o app de formas dificeis de diagnosticar.

- **A captura usa o screencast do Chrome DevTools Protocol.** O gravador
  embutido do Playwright ignora iframes de outro dominio, entao mapas e
  players sairiam como area cinza. Capturar por screenshots resolveria os
  iframes, mas congela a pagina a cada quadro e as animacoes sumiriam. O
  screencast recebe os quadros do compositor e atende aos dois casos.

- **Nao force cabecalhos `Sec-Ch-Ua`.** Eles sao enviados em toda requisicao,
  inclusive nas chamadas internas de widgets. As APIs do Google recusam
  requisicoes com esses cabecalhos inconsistentes, e o Google Maps embutido
  deixa de carregar qualquer tile.

- **Nao clique em seletores genericos de fechar.** Widgets como o Google Maps
  tambem tem botoes com `aria-label="Close"`, e o clique desliga o mapa em vez
  do banner de cookies. Use apenas seletores especificos de plataformas de
  consentimento.

- **Binarios precisam sair do `app.asar`.** No app empacotado, `existsSync`
  responde `true` para caminhos dentro do asar, mas o Windows nao executa
  binarios de la. Por isso `runtimePaths.ts` prioriza `app.asar.unpacked`.

## Regra De Produto Importante

Os videos gerados devem preservar a aparencia original do site do usuario. Nao adicione filtro, marca, dark mode forcado ou identidade visual do app sobre a gravacao. A identidade visual do projeto vale para o app, o site e a documentacao, nunca como filtro no video final.

## Reportando Problemas

Ao abrir uma issue, inclua:

- O comando completo que voce rodou.
- O site usado no teste, se for publico.
- O que voce esperava e o que aconteceu.
- Seu sistema operacional e a versao do Node.js.
