# Site Story Recorder

Transforme o link de um site em um video vertical profissional, pronto para Stories, Reels e Shorts.

```text
Cole o link -> escolha desktop ou mobile -> o app grava -> receba o video vertical pronto
```

Tudo roda localmente no seu computador. Sem login, sem servico pago, sem nuvem.

## O Que Ele Faz

O Site Story Recorder abre o site em um navegador automatizado, faz um scroll suave do topo ate o final da pagina, grava esse percurso e exporta um MP4 sempre em **1080 x 1920**.

Voce escolhe como o site sera aberto:

- **Desktop** - grava a versao de computador do site.
- **Mobile** - grava a versao de celular do site.

Nos dois casos a saida final continua vertical, em 1080 x 1920.

## O Problema Que Ele Resolve

Gravar a apresentacao de um site em formato vertical normalmente exige abrir o site, configurar um gravador de tela, ajustar resolucao, rolar com cuidado, editar, cortar no formato de Stories e exportar. Isso toma tempo, exige nocao de edicao e costuma gerar um resultado amador.

Aqui, isso vira um comando.

## Status Atual

Esta e a versao **v0.1 (MVP)**: o motor de gravacao esta funcionando e e usado pela linha de comando.

O instalador `.exe`, em que basta baixar, clicar e usar sem instalar mais nada, e o objetivo do projeto e esta no roadmap para a v1.0. Por enquanto, o uso exige Node.js e terminal.

## Requisitos

- [Node.js](https://nodejs.org) 20 ou superior.

Nada alem disso. O Chromium e o FFmpeg sao baixados automaticamente na instalacao.

## Instalacao

```bash
git clone https://github.com/stackobr/recorder.git
cd recorder
npm install
```

O `npm install` ja baixa o Chromium usado pelo Playwright.

## Como Usar

Gravar em modo desktop:

```bash
npm run record -- --url https://exemplo.com --mode desktop
```

Gravar em modo mobile:

```bash
npm run record -- --url https://exemplo.com --mode mobile
```

Sem `--output`, o video e salvo em `output/` com o nome baseado no dominio, por exemplo `exemplo-com-desktop.mp4`.

### Exemplos

```bash
# Escolhendo onde salvar
npm run record -- --url https://exemplo.com --mode desktop --output ./output/demo.mp4

# Duracao fixa de 30 segundos
npm run record -- --url https://exemplo.com --duration 30

# Scroll mais lento, para sites com muitas animacoes
npm run record -- --url https://exemplo.com --speed slow

# 60 fps e fundo branco
npm run record -- --url https://exemplo.com --fps 60 --background white

# Acompanhar a gravacao com o navegador visivel
npm run record -- --url https://exemplo.com --headed
```

### Opcoes

| Opcao | Descricao | Padrao |
| --- | --- | --- |
| `--url` | URL do site a gravar. **Obrigatorio.** | - |
| `--mode` | Modo de captura: `desktop` ou `mobile`. | `desktop` |
| `--output` | Caminho do MP4 final. | `output/<dominio>-<modo>.mp4` |
| `--duration` | Duracao do scroll em segundos. | calculada pela pagina |
| `--speed` | Velocidade do scroll: `slow`, `medium` ou `fast`. | `medium` |
| `--fps` | Quadros por segundo: `24`, `30` ou `60`. | `30` |
| `--intro-pause` | Pausa antes do scroll, em segundos. | `2` |
| `--outro-pause` | Pausa depois do scroll, em segundos. | `2` |
| `--background` | Cor das margens do video. | `#0B0B0F` |
| `--headed` | Mostra a janela do navegador durante a gravacao. | desligado |
| `--keep-temp` | Mantem os arquivos temporarios da captura. | desligado |
| `--help` | Mostra a ajuda. | - |

Quando `--duration` nao e informado, a duracao vem da altura da pagina e da velocidade escolhida, entre 4 e 120 segundos.

## Como Funciona

```text
URL -> Playwright abre o site no viewport escolhido
    -> pausa inicial para o site estabilizar
    -> scroll suave com easing ate o final da pagina
    -> pausa final
    -> FFmpeg amplia e centraliza em 1080 x 1920
    -> MP4 pronto
```

O modo escolhido muda apenas **como o site e aberto**:

| | Viewport de captura | Enquadramento final |
| --- | --- | --- |
| Desktop | 1440 x 900 | ocupa toda a largura, com margens em cima e embaixo |
| Mobile | 540 x 960 (9:16) | preenche a tela inteira |

O modo mobile usa a proporcao 9:16 e user agent de celular, entao o site serve o layout mobile real e a captura preenche o video sem tarjas laterais.

### O Visual Do Seu Site E Preservado

O video final nao recebe filtro, marca, dark mode forcado nem identidade visual do app. As cores e o layout originais do site sao mantidos. A unica coisa adicionada e a margem neutra necessaria para completar o formato vertical, e ela e configuravel com `--background`.

## Tecnologias

- **Node.js + TypeScript** - base do projeto.
- **Playwright** - automacao do navegador e captura.
- **FFmpeg** - composicao e exportacao do video.

O FFmpeg e o Chromium vem empacotados como dependencias, entao nao e preciso instalar nada manualmente.

## Testar O MVP

```bash
# Verificar tipos
npm run typecheck

# Gerar build
npm run build

# Rodar a versao compilada
npm run start -- --url https://example.com --mode desktop
```

Depois de gerar um video, confira:

- O arquivo MP4 foi criado e abre normalmente.
- O video esta em 1080 x 1920.
- O modo desktop mostra o layout desktop; o mobile mostra o layout mobile.
- O scroll esta suave e nao pula secoes.
- As cores originais do site foram preservadas.

Para inspecionar os detalhes tecnicos do arquivo:

```bash
npx ffprobe ./output/seu-video.mp4
```

## Limitacoes Conhecidas

- Sites que exigem login nao sao o foco desta versao.
- Alguns sites bloqueiam navegadores automatizados.
- Banners de cookies sao fechados automaticamente quando possivel, mas nem todos os formatos sao reconhecidos.
- Ainda nao ha suporte a multiplas paginas em um unico video.
- Ainda nao existe interface grafica: por enquanto o uso e via CLI.

## Roadmap

- [x] **v0.1** - CLI funcional, scroll suave, exportacao MP4 1080 x 1920, modos desktop e mobile.
- [ ] **v0.2** - Moldura de navegador, presets visuais, zoom suave.
- [ ] **v0.3** - Multiplas URLs concatenadas em um unico video.
- [ ] **v0.4** - Interface desktop com barra de progresso e pasta de saida.
- [ ] **v1.0** - App completo para Windows com instalador `.exe`.

## Documentacao

- [Ideia e plano do produto](docs/IDEIA_E_PLANO_DO_PRODUTO.md)
- [MVP tecnico](docs/MVP_TECNICO.md)
- [Comandos de desenvolvimento](docs/COMANDOS_DESENVOLVIMENTO.md)

## Contribuindo

Contribuicoes sao bem-vindas. Veja o [guia de contribuicao](CONTRIBUTING.md).

## Responsabilidade

O conteudo gravado e de responsabilidade de quem usa a ferramenta. Respeite os direitos autorais e os termos de uso dos sites que voce gravar.

## Licenca

[MIT](LICENSE).
