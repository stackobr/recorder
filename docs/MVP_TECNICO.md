# MVP Tecnico - Site Story Recorder

## Objetivo Do MVP

Criar uma primeira versao funcional que recebe uma URL, permite escolher captura desktop ou mobile, abre o site automaticamente, grava um scroll suave e exporta um video MP4 sempre em 1080 x 1920.

O MVP nao precisa ter todos os recursos finais. Ele precisa provar que o fluxo principal funciona:

```text
URL do site -> modo desktop/mobile -> captura automatica -> scroll suave -> MP4 vertical final
```

## Stack Inicial Recomendada

- Node.js
- TypeScript
- Playwright
- FFmpeg
- React + Electron, em uma etapa posterior

Para comecar rapido, a primeira versao deve ser CLI. Depois que a captura e o video estiverem bons, criamos o app desktop.

## Por Que Comecar Pela CLI

A CLI reduz complexidade no inicio. Antes de desenhar interface, precisamos resolver os pontos mais importantes:

- Abrir site de forma confiavel.
- Controlar viewport desktop ou mobile.
- Fazer scroll suave.
- Capturar video ou frames.
- Transformar a captura em video vertical.
- Exportar com qualidade.

Quando isso estiver funcionando, a interface desktop vira uma camada por cima.

## Fluxo Tecnico Do MVP

1. Receber URL pelo terminal.
2. Receber modo de captura: desktop ou mobile.
3. Criar uma pasta temporaria para a captura.
4. Abrir Chromium com Playwright.
5. Configurar viewport conforme o modo escolhido.
6. Navegar ate a URL.
7. Esperar carregamento da pagina.
8. Iniciar gravacao.
9. Fazer scroll suave ate o final.
10. Encerrar gravacao.
11. Usar FFmpeg para compor em 1080 x 1920.
12. Salvar o arquivo MP4 final.

## Comando Desejado

```bash
npm run record -- --url https://exemplo.com --mode desktop --output ./output/video.mp4
```

Parametros iniciais:

- `--url`: link do site.
- `--mode`: modo de captura, podendo ser `desktop` ou `mobile`.
- `--output`: caminho do video final.
- `--duration`: duracao desejada em segundos, opcional.
- `--speed`: velocidade do scroll, opcional.
- `--fps`: 30 ou 60, opcional.

## Estrutura Inicial Do Codigo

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
```

## Responsabilidades

### `cli.ts`

- Ler argumentos.
- Validar URL.
- Validar modo de captura.
- Chamar gravacao.
- Chamar composicao do video.
- Mostrar progresso no terminal.

### `browser.ts`

- Iniciar Playwright.
- Configurar Chromium.
- Aplicar viewport desktop ou mobile.
- Criar contexto de gravacao.
- Fechar navegador com seguranca.

### `scroll.ts`

- Executar scroll suave dentro da pagina.
- Calcular altura total.
- Aplicar easing.
- Respeitar duracao ou velocidade configurada.

### `recordPage.ts`

- Abrir URL.
- Esperar carregamento.
- Fazer pausa inicial.
- Chamar scroll.
- Fazer pausa final.
- Retornar caminho do video bruto.

### `composeVertical.ts`

- Receber video bruto desktop ou mobile.
- Criar saida 1080 x 1920.
- Posicionar o site dentro de uma janela central.
- Aplicar fundo e margem.
- Exportar MP4 final.

### `ffmpeg.ts`

- Montar comandos FFmpeg.
- Verificar se FFmpeg esta disponivel.
- Executar processamento.
- Capturar erros.

## Primeira Versao Da Composicao

No MVP, a composicao pode ser simples:

- Fundo neutro e discreto.
- Video do site centralizado.
- Largura ajustada conforme modo desktop ou mobile.
- Altura proporcional.
- Margens verticais.
- Sem textos extras.
- Sem alterar as cores do site gravado.
- Sem aplicar identidade visual do app por cima da gravacao.
- Aparencia limpa e profissional.

Depois, adicionamos:

- Moldura de navegador.
- Sombras.
- Presets visuais.
- Zoom suave.
- Fundo customizado.

## Diretriz Visual Do App/Site

Mesmo sendo uma primeira versao, a interface do app e a presenca do projeto no GitHub devem seguir a identidade do produto:

- Ultra minimalista.
- Futurista.
- Premium.
- Tecnologico.
- Dark mode.
- Preto profundo, cinza grafite, branco e azul eletrico.
- Glow azul apenas em detalhes controlados.
- Grid limpo.
- Hierarquia clara.
- Sensacao de software de alto nivel.

Essa diretriz vale para:

- Interface desktop futura.
- Site/landing page do produto.
- README.
- Screenshots.
- Pagina de apresentacao no GitHub.

Essa diretriz nao deve ser aplicada como filtro visual nos videos gerados. Os videos precisam preservar a aparencia original dos sites dos usuarios.

## Qualidade Inicial Do Video

Configuracao recomendada:

- Resolucao: 1080 x 1920.
- FPS: 30.
- Codec: H.264.
- Preset FFmpeg: `slow` ou `medium`.
- CRF: entre 18 e 23.
- Formato: MP4.

## Checklist Do MVP

- [ ] Criar projeto Node + TypeScript.
- [ ] Instalar Playwright.
- [ ] Instalar/validar FFmpeg.
- [ ] Criar CLI basica.
- [ ] Validar URL.
- [ ] Validar modo de captura: desktop ou mobile.
- [ ] Abrir pagina em Chromium.
- [ ] Configurar viewport desktop.
- [ ] Configurar viewport mobile.
- [ ] Implementar scroll suave.
- [ ] Gravar video bruto.
- [ ] Compor video vertical.
- [ ] Exportar MP4.
- [ ] Testar com 3 sites diferentes.
- [ ] Documentar uso no README.

## Testes Manuais Iniciais

Usar sites de teste com caracteristicas diferentes:

- Landing page simples.
- Site com animacoes ao scroll.
- Site comprido com varias secoes.

Verificar:

- O site carrega corretamente.
- O scroll nao pula secoes.
- As animacoes aparecem.
- O video nao fica tremido.
- O resultado fica bom em tela de celular.
- A saida final fica sempre em 1080 x 1920.
- O modo desktop grava o layout desktop do site.
- O modo mobile grava o layout mobile do site.
- O arquivo final abre normalmente.

## Caminho Para App Desktop

Depois do MVP CLI funcionar:

1. Criar interface com Electron + React.
2. Criar formulario para URL.
3. Criar configuracoes visuais.
4. Mostrar progresso.
5. Permitir escolher pasta de saida.
6. Gerar instalador `.exe`.

## Prompt Inicial Para Claude Code

Quando formos comecar a producao no VSCode, podemos usar este prompt:

```text
Quero criar o MVP do projeto Site Story Recorder.

Leia os documentos em docs/IDEIA_E_PLANO_DO_PRODUTO.md e docs/MVP_TECNICO.md.

Implemente primeiro uma CLI em Node.js + TypeScript que recebe uma URL e um modo de captura, `desktop` ou `mobile`. Use Playwright para abrir o site no viewport escolhido, faca scroll suave ate o final da pagina, grave o resultado e use FFmpeg para exportar um video vertical sempre em 1080 x 1920 em MP4.

Priorize codigo simples, modular e bem documentado. Comece criando a estrutura do projeto, package.json, tsconfig, scripts npm e os arquivos principais em src/.
```

## Criterio De Sucesso Do MVP

O MVP sera considerado pronto quando conseguirmos rodar um comando com uma URL publica, escolher `desktop` ou `mobile` e receber um arquivo MP4 vertical, sempre em 1080 x 1920, mostrando o site no modo escolhido com scroll suave do topo ao fim.
