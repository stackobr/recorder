# Comandos De Desenvolvimento

Este documento e o guia pratico para desenvolver o Site Story Recorder usando VSCode + Claude Code, testar localmente e preparar o projeto para publicar no GitHub.

## 1. Preparar O Ambiente

### Verificar Node.js

```bash
node -v
npm -v
```

Recomendado:

- Node.js 20 ou superior.
- npm 10 ou superior.

### Verificar Git

```bash
git --version
```

### Verificar FFmpeg

```bash
ffmpeg -version
```

Se o comando nao existir, o FFmpeg ainda precisa ser instalado no computador. O projeto depende dele para montar e exportar os videos.

## 2. Abrir O Projeto No VSCode

Na pasta do projeto:

```bash
code .
```

Dentro do VSCode, abra o terminal integrado:

```text
Ctrl + `
```

## 3. Fluxo Recomendado Com Claude Code

Use o Claude Code como parceiro de implementacao, mas sempre guiado pelos documentos do projeto.

Prompt inicial recomendado:

```text
Leia todos os documentos dentro da pasta docs/.

Vamos desenvolver o projeto Site Story Recorder com foco no MVP tecnico.

Objetivo: criar uma CLI em Node.js + TypeScript que recebe uma URL e permite escolher o modo de captura, `desktop` ou `mobile`. Use Playwright para abrir o site no viewport escolhido, faca scroll suave ate o final da pagina, grave a apresentacao e use FFmpeg para exportar um video vertical sempre em 1080 x 1920 em MP4.

Crie a estrutura inicial do projeto, package.json, tsconfig, scripts npm e os arquivos principais em src/.

Antes de implementar, explique rapidamente a estrutura que voce vai criar. Depois implemente de forma incremental e testavel.
```

Prompts uteis durante o desenvolvimento:

```text
Analise o codigo atual e me diga qual e o proximo passo mais importante para concluir o MVP.
```

```text
Implemente apenas a parte de captura com Playwright e deixe testes manuais claros no README.
```

```text
Agora implemente a opcao de modo de captura com `--mode desktop` e `--mode mobile`, mantendo a saida final sempre em 1080 x 1920.
```

```text
Agora implemente a composicao vertical com FFmpeg, mantendo o visual do site gravado sem aplicar identidade visual do app por cima.
```

```text
Revise o codigo como se fosse um projeto open source publico no GitHub. Procure bugs, organizacao ruim, nomes confusos e pontos sem tratamento de erro.
```

## 4. Criar Projeto Node + TypeScript

Quando comecar a implementacao:

```bash
npm init -y
```

Instalar dependencias principais:

```bash
npm install playwright
```

Instalar dependencias de desenvolvimento:

```bash
npm install -D typescript tsx @types/node
```

Instalar navegador do Playwright:

```bash
npx playwright install chromium
```

Criar `tsconfig.json`:

```bash
npx tsc --init
```

## 5. Scripts Recomendados No package.json

Quando o projeto estiver criado, manter scripts parecidos com estes:

```json
{
  "scripts": {
    "dev": "tsx src/cli.ts",
    "record": "tsx src/cli.ts",
    "typecheck": "tsc --noEmit",
    "build": "tsc",
    "start": "node dist/cli.js"
  }
}
```

## 6. Estrutura Inicial Recomendada

```text
src/
  cli.ts
  recorder/
    browser.ts
    scroll.ts
    recordPage.ts
  video/
    composeVertical.ts
    ffmpeg.ts
  utils/
    paths.ts
    validateUrl.ts
docs/
  IDEIA_E_PLANO_DO_PRODUTO.md
  MVP_TECNICO.md
  COMANDOS_DESENVOLVIMENTO.md
output/
  .gitkeep
tmp/
  .gitkeep
```

Pastas `output/` e `tmp/` devem existir localmente, mas os videos e arquivos temporarios nao devem ir para o GitHub.

## 7. Comandos Para Rodar O MVP

Rodar com uma URL:

```bash
npm run record -- --url https://exemplo.com --mode desktop --output ./output/exemplo-desktop.mp4
```

Rodar em modo mobile:

```bash
npm run record -- --url https://exemplo.com --mode mobile --output ./output/exemplo-mobile.mp4
```

Rodar com duracao personalizada:

```bash
npm run record -- --url https://exemplo.com --mode desktop --output ./output/exemplo.mp4 --duration 30
```

Rodar com FPS:

```bash
npm run record -- --url https://exemplo.com --mode mobile --output ./output/exemplo.mp4 --fps 60
```

## 8. Comandos De Qualidade

Verificar TypeScript:

```bash
npm run typecheck
```

Gerar build:

```bash
npm run build
```

Rodar build compilado:

```bash
npm run start -- --url https://exemplo.com --mode desktop --output ./output/exemplo-build.mp4
```

## 9. Testes Manuais Obrigatorios

Testar pelo menos 3 tipos de site:

```bash
npm run record -- --url https://example.com --mode desktop --output ./output/test-example-desktop.mp4
```

```bash
npm run record -- --url https://www.wikipedia.org --mode mobile --output ./output/test-wikipedia-mobile.mp4
```

```bash
npm run record -- --url https://github.com --mode desktop --output ./output/test-github-desktop.mp4
```

Para cada site importante, testar os dois modos:

```bash
npm run record -- --url https://example.com --mode desktop --output ./output/example-desktop.mp4
```

```bash
npm run record -- --url https://example.com --mode mobile --output ./output/example-mobile.mp4
```

Checklist depois de cada video:

- O arquivo MP4 foi criado.
- O video esta em 1080 x 1920.
- O modo desktop grava o layout desktop do site.
- O modo mobile grava o layout mobile do site.
- O scroll esta suave.
- O video nao corta partes importantes.
- As cores originais do site foram preservadas.
- O app nao aplicou identidade visual propria sobre a gravacao.
- O arquivo abre normalmente no player do sistema.

Verificar detalhes tecnicos do video com FFmpeg:

```bash
ffprobe ./output/test-example-desktop.mp4
```

## 10. .gitignore Recomendado

Criar um arquivo `.gitignore` com:

```gitignore
node_modules/
dist/
.env
.env.local
output/*
tmp/*
*.mp4
*.webm
*.mov
*.log

!output/.gitkeep
!tmp/.gitkeep
```

## 11. Git - Fluxo De Trabalho

Inicializar Git:

```bash
git init
```

Ver status:

```bash
git status
```

Adicionar arquivos:

```bash
git add README.md docs/ package.json package-lock.json tsconfig.json src/ .gitignore
```

Criar primeiro commit:

```bash
git commit -m "Initial project planning and MVP structure"
```

Commits recomendados durante o desenvolvimento:

```bash
git commit -m "Add Playwright page recorder"
```

```bash
git commit -m "Add smooth scrolling capture flow"
```

```bash
git commit -m "Add desktop and mobile capture modes"
```

```bash
git commit -m "Add vertical video composition with FFmpeg"
```

```bash
git commit -m "Document MVP usage and testing workflow"
```

## 12. Criar Repositorio No GitHub

Opcoes de nome:

- `site-story-recorder`
- `webstory-recorder`
- `scrollreel`
- `site-reel`

Nome recomendado:

```text
site-story-recorder
```

Depois de criar o repositorio no GitHub, conectar localmente:

```bash
git remote add origin https://github.com/SEU_USUARIO/site-story-recorder.git
```

Definir branch principal:

```bash
git branch -M main
```

Subir primeira versao:

```bash
git push -u origin main
```

## 13. README Para GitHub

Antes de divulgar, o README deve ter:

- Nome do projeto.
- Descricao curta.
- Problema que resolve.
- GIF ou video demonstrativo.
- Como instalar.
- Como usar.
- Exemplos de comando.
- Requisitos: Node.js, FFmpeg e Chromium/Playwright.
- Roadmap.
- Status do projeto.
- Licenca.
- Como contribuir.

## 14. Tags Recomendadas No GitHub

Adicionar estes topicos no repositorio:

```text
screen-recorder
website-recorder
playwright
ffmpeg
electron
vertical-video
stories
reels
shorts
open-source
typescript
automation
```

## 15. Preparar Release

Quando o MVP estiver funcionando:

```bash
npm run typecheck
npm run build
```

Testar comando compilado:

```bash
npm run start -- --url https://example.com --mode desktop --output ./output/release-test-desktop.mp4
```

```bash
npm run start -- --url https://example.com --mode mobile --output ./output/release-test-mobile.mp4
```

Criar tag:

```bash
git tag v0.1.0
```

Subir tag:

```bash
git push origin v0.1.0
```

No GitHub, criar uma release com:

- Titulo: `v0.1.0 - First MVP`
- Descricao do que funciona.
- Limitacoes conhecidas.
- Comandos de uso.
- Proximos passos.

## 16. Ordem Produtiva De Desenvolvimento

Siga esta ordem para evitar bagunca:

1. Documentacao.
2. Projeto Node + TypeScript.
3. CLI simples lendo argumentos.
4. Validacao de URL.
5. Validacao do modo de captura: desktop ou mobile.
6. Playwright abrindo site.
7. Viewport desktop.
8. Viewport mobile.
9. Scroll suave.
10. Gravacao bruta.
11. FFmpeg gerando video vertical 1080 x 1920.
12. Testes manuais com sites reais nos dois modos.
13. README forte.
14. GitHub.
15. Release v0.1.0.
16. Interface desktop.
17. Instalador `.exe`.

## 17. Regra De Ouro

Nao comece pelo app desktop.

Primeiro faca o motor funcionar:

```text
URL -> modo desktop/mobile -> navegador -> scroll -> gravacao -> MP4 vertical 1080 x 1920
```

Depois que esse motor estiver bom, criar a interface desktop sera muito mais rapido e seguro.
