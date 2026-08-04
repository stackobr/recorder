<div align="center">

<img src="assets/icon.png" width="110" alt="Recorder" />

# Recorder

**Transforma qualquer link de site em vídeos profissionais**

Cole o link, escolha desktop ou mobile, clique em gerar.
Receba um MP4 vertical em 1080 × 1920, pronto para Stories, Reels e Shorts.

[![Baixar](https://img.shields.io/badge/Baixar%20para%20Windows-2F7FFF?style=for-the-badge&logo=windows&logoColor=white)](../../releases/latest)
[![Licença MIT](https://img.shields.io/badge/licença-MIT-1f1f2b?style=for-the-badge)](LICENSE)

</div>

---

## Instalação

**Não precisa instalar mais nada.** Sem Node.js, sem FFmpeg, sem terminal.

1. Baixe o **`Recorder-Setup.exe`** na [página de releases](../../releases/latest)
2. Dê dois cliques no arquivo
3. Clique em **Instalar**
4. Abra o Recorder pelo atalho na área de trabalho

O navegador de gravação e o processador de vídeo já vêm dentro do instalador.

> **Aviso do Windows ao abrir:** como o instalador não tem assinatura digital paga, o Windows pode exibir "Windows protegeu o computador". Clique em **Mais informações** e depois em **Executar assim mesmo**.

---

## Como usar

1. **Cole o link** do site que você quer gravar
2. **Escolha o modo**
   - **Desktop** — grava o site como aparece no computador
   - **Mobile** — grava o site como aparece no celular
3. **Escolha a pasta** onde salvar (o padrão é `Vídeos\Recorder`)
4. Clique em **Gerar vídeo**

Acompanhe o progresso pelas etapas na tela. Ao terminar, use os botões **Abrir vídeo** ou **Abrir pasta**.

---

## O que ele faz por você

Antes de começar a gravar, o Recorder prepara o site para que a apresentação fique limpa:

- **Carrega a página inteira**, percorrendo-a três vezes para que imagens, seções e animações estejam prontas
- **Fecha avisos de cookies** automaticamente
- **Espera mapas, vídeos e widgets** terminarem de desenhar
- **Só então grava** — o vídeo abre direto no site montado, sem tela branca e sem carregamento à vista

Durante a gravação:

- **Scroll cinematográfico** — largada suave, ritmo constante no meio e desaceleração no final
- **Captura tudo o que aparece na tela**, incluindo animações CSS, vídeos e Google Maps incorporado
- **Preserva o visual original** do site: sem filtro, sem marca d'água, sem dark mode forçado

---

## Especificações do vídeo

| | |
|---|---|
| Resolução | 1080 × 1920 (9:16 vertical) |
| Taxa de quadros | 60 fps |
| Codec | H.264 (MP4) |
| Qualidade | CRF 14, preset `veryslow` |
| Cor | BT.709 |
| Duração | automática, conforme o tamanho da página |

Formato aceito diretamente por Instagram, TikTok, YouTube Shorts, Kwai e LinkedIn.

---

## Limitações conhecidas

- **Windows apenas** por enquanto. macOS e Linux estão no roadmap.
- **Sites com login** não são o foco desta versão.
- **Alguns sites bloqueiam navegadores automatizados.** O app tenta novamente com espera progressiva e avisa se o bloqueio persistir. Grandes varejistas costumam ser os casos mais difíceis.
- **Widgets que exigem interação real** podem aparecer vazios em casos raros.

---

## Para desenvolvedores

<details>
<summary>Rodar a partir do código-fonte</summary>

### Requisitos

- [Node.js](https://nodejs.org) 20 ou superior

### Instalação

```bash
git clone https://github.com/stackobr/recorder.git
cd recorder
npm install
```

O `npm install` baixa o Chromium usado na gravação.

### Comandos

```bash
npm run app        # abre o aplicativo
npm run dev        # usa pela linha de comando
npm run typecheck  # verifica os tipos
npm run dist       # gera o instalador .exe em release/
```

### Linha de comando

```bash
npm run record -- --url https://exemplo.com --mode desktop
npm run record -- --url https://exemplo.com --mode mobile --fps 30
npm run record -- --help
```

### Estrutura

```text
src/
  cli.ts               entrada da linha de comando
  options.ts           validação das opções, compartilhada
  record.ts            fluxo principal de gravação
  desktop/             aplicativo Electron
    main.ts            processo principal, janela e IPC
    preload.cjs        ponte segura com a interface
    ui/                interface
  recorder/
    browser.ts         abre o Chromium no viewport escolhido
    recordPage.ts      preparo da página e orquestração
    frameCapture.ts    captura via screencast do Chrome
    scroll.ts          medição e duração do scroll
  video/
    ffmpeg.ts          execução do FFmpeg e do FFprobe
    composeVertical.ts composição do vídeo 1080 × 1920
  utils/               caminhos, erros, validação e log
```

### Como a captura funciona

A gravação usa o **screencast do Chrome DevTools Protocol**, que recebe os quadros direto do compositor do navegador.

Foi a única abordagem que atendeu aos dois requisitos ao mesmo tempo:

- O gravador embutido do Playwright ignora iframes de outro domínio, então mapas e players sairiam como área cinza
- Capturar por screenshots congela a página a cada quadro, então animações não apareceriam

### Trocar a logo

Substitua `assets/logo.png` e rode:

```bash
npm run icons
```

Os cantos arredondados no estilo iOS e todos os tamanhos são gerados automaticamente.

</details>

---

## Tecnologias

[Electron](https://www.electronjs.org) · [Playwright](https://playwright.dev) · [FFmpeg](https://ffmpeg.org) · [TypeScript](https://www.typescriptlang.org)

## Responsabilidade

O conteúdo gravado é de responsabilidade de quem usa a ferramenta. Respeite os direitos autorais e os termos de uso dos sites que você gravar.

## Licença

[MIT](LICENSE) — livre para usar, modificar e distribuir.
