# Site Story Recorder

## 1. Visao Geral

O objetivo e criar um app/software gratuito e open source que recebe um ou mais links de sites e entrega automaticamente um video vertical pronto para postar em Stories, Reels ou Shorts.

O video final deve ter sempre formato 1080 x 1920 pixels, com qualidade profissional. Antes de gravar, o usuario escolhe se quer capturar o site na versao desktop ou na versao mobile. O sistema entra no site, carrega a pagina no modo escolhido, rola devagar para baixo, captura animacoes, secoes, efeitos visuais e paginas secundarias informadas pelo usuario.

Tudo deve rodar localmente no computador do usuario. A ideia e nao depender de servicos pagos, APIs externas ou hospedagem obrigatoria. O usuario instala o programa, coloca o link, ajusta algumas opcoes e recebe o video pronto.

## 2. Problema Que O Produto Resolve

Hoje, para gravar uma apresentacao profissional de um site em formato vertical, a pessoa normalmente precisa:

- Abrir o site manualmente.
- Configurar gravador de tela.
- Ajustar resolucao.
- Fazer scroll com cuidado.
- Editar o video.
- Cortar no formato de Stories.
- Adicionar acabamento visual.
- Exportar em boa qualidade.

Isso toma tempo, exige conhecimento de edicao e frequentemente gera um resultado amador. O nosso app transforma esse processo em uma acao simples: informar o link e gerar o video.

## 3. Publico-Alvo

- Desenvolvedores que querem apresentar seus projetos.
- Designers e agencias que precisam mostrar sites para clientes.
- Criadores de landing pages.
- Freelancers.
- Pequenas empresas.
- Pessoas que publicam portfolio no Instagram, TikTok, YouTube Shorts e LinkedIn.
- Comunidade open source que quer uma ferramenta gratuita para demonstrar sites.

## 4. Proposta De Valor

"Cole o link do seu site e receba um video vertical profissional, pronto para postar."

Diferenciais:

- 100% local.
- Gratuito.
- Open source.
- Exportacao 1080 x 1920.
- Escolha entre captura desktop ou mobile.
- Video final sempre vertical, pronto para Stories, Reels e Shorts.
- Scroll automatico suave.
- Suporte a multiplas paginas.
- Presets de estilo profissional.
- Sem depender de plataformas pagas.
- Criado para gerar demonstracoes bonitas, nao apenas gravacoes cruas.

## 5. Experiencia Do Usuario

### Fluxo Principal

1. Usuario abre o app.
2. Cola o link principal do site.
3. Opcionalmente adiciona links secundarios.
4. Escolhe o modo de captura: desktop ou mobile.
5. Escolhe o estilo visual do video, quando houver presets.
6. Define duracao aproximada ou velocidade do scroll.
7. Clica em "Gerar video".
8. O sistema abre o site em navegador automatizado.
9. Aguarda carregamento completo.
10. Grava o site no viewport escolhido.
11. Faz scroll suave ate o final da pagina.
12. Repete para links secundarios, se existirem.
13. Monta tudo em um video vertical 1080 x 1920.
14. Exporta o arquivo final em MP4.

### Exemplo De Uso

Entrada:

- Link principal: `https://meusite.com`
- Links secundarios:
  - `https://meusite.com/sobre`
  - `https://meusite.com/servicos`
  - `https://meusite.com/contato`

Saida:

- `meusite-story-recorder.mp4`
- Resolucao: 1080 x 1920
- Formato: MP4
- Pronto para Stories/Reels/Shorts
- Captura: desktop ou mobile, conforme escolha do usuario

## 6. Requisitos Funcionais

### MVP Obrigatorio

- Campo para inserir URL principal.
- Lista opcional de URLs secundarias.
- Validacao basica dos links.
- Escolha de modo de captura: desktop ou mobile.
- Captura automatica do site no viewport escolhido.
- Scroll suave automatico.
- Gravacao em video vertical 1080 x 1920.
- Exportacao em MP4.
- Interface simples de desktop.
- Pasta de saida configuravel.
- Barra de progresso.
- Logs simples do processo.
- Botao para abrir a pasta do video final.

### Recursos Importantes Para Versao 1.0

- Presets de velocidade:
  - Lento
  - Medio
  - Rapido
- Presets de visual:
  - Clean profissional
  - Dark cinematic
  - Light minimal
  - Glass/modern
- Pausa inicial antes do scroll.
- Pausa final depois do scroll.
- Corte automatico de excesso.
- Nome automatico do arquivo baseado no dominio.
- Captura de pagina completa mesmo com animacoes.
- Suporte a sites responsivos e sites pesados.
- Mensagens de erro amigaveis.

### Recursos Avancados

- Gravar cliques em botoes especificos.
- Capturar interacoes simples.
- Detectar secoes automaticamente.
- Inserir titulo curto no inicio.
- Inserir logo/imagem do usuario.
- Inserir musica local escolhida pelo usuario.
- Inserir legenda ou chamada final.
- Escolher fundo do video.
- Zoom suave em partes importantes.
- Exportar tambem em 9:16, 1:1 e 16:9.
- Criar fila de varios sites.
- Salvar projetos.
- CLI para usuarios avancados.

## 7. Requisitos Nao Funcionais

- Rodar localmente no computador.
- Nao exigir servicos pagos.
- Funcionar sem login.
- Priorizar Windows inicialmente, com caminho futuro para macOS e Linux.
- Ser open source.
- Ter documentacao clara no GitHub.
- Ser facil de instalar.
- Ter codigo organizado para receber contribuicoes.
- Usar tecnologias populares e confiaveis.
- Gerar videos com qualidade visual alta.

## 8. Decisoes Tecnicas Iniciais

### Stack Recomendada

Para o primeiro produto completo:

- App desktop: Electron ou Tauri.
- Interface: React + TypeScript.
- Automacao do navegador: Playwright.
- Renderizacao/captura: Playwright + Chromium.
- Processamento de video: FFmpeg local.
- Empacotamento para Windows: Electron Builder ou Tauri Bundler.
- Configuracoes/projetos: JSON local.

### Por Que Playwright

Playwright permite abrir sites de forma automatizada, controlar viewport, esperar carregamento, executar scroll, capturar frames/video e lidar melhor com paginas modernas.

### Por Que FFmpeg

FFmpeg e gratuito, poderoso e usado profissionalmente para conversao, composicao, cortes, filtros e exportacao de video.

### Desktop Primeiro

Como o processamento sera local, um app desktop e melhor do que um site hospedado. O usuario instala no proprio computador e o app usa os recursos locais para gravar e exportar.

## 9. Modos De Captura E Composicao Do Video

O usuario deve poder escolher qual versao do site sera gravada:

- Desktop.
- Mobile.

Essa escolha altera o viewport usado para abrir e gravar o site. O formato final do video nao muda.

Regra principal:

```text
Captura desktop ou mobile -> saida final sempre 1080 x 1920
```

### Captura Desktop

Quando o usuario escolher desktop, o site deve ser aberto em proporcao de computador, por exemplo:

- Viewport do site: 1440 x 900 ou 1366 x 768.
- Video final: 1080 x 1920.

Dentro do video vertical, o site desktop pode aparecer como uma janela de navegador centralizada, com margem superior e inferior. Isso cria a sensacao de apresentacao profissional, em vez de apenas uma tela cortada.

### Captura Mobile

Quando o usuario escolher mobile, o site deve ser aberto em proporcao de celular, por exemplo:

- Viewport do site: 390 x 844, 393 x 852 ou 430 x 932.
- Video final: 1080 x 1920.

Nesse modo, o site mobile pode ocupar melhor a area vertical. O app deve preservar o layout mobile real do site, sem forcar desktop e sem alterar a identidade visual da pagina.

### Layout Visual Sugerido

- Fundo elegante.
- Janela do site com cantos discretos.
- Sombra suave.
- Barra superior simulando navegador.
- Site em desktop ou mobile, conforme modo escolhido.
- Movimento de scroll suave.
- Opcional: leve zoom in/out muito sutil.

### Qualidade De Exportacao

Configuracao inicial sugerida:

- Resolucao: 1080 x 1920.
- FPS: 30 ou 60.
- Codec: H.264.
- Formato: MP4.
- Bitrate: alto o suficiente para redes sociais.
- Audio: opcional.

## 10. Controle Do Scroll

O scroll precisa parecer humano, suave e premium.

Opcoes:

- Velocidade fixa por pagina.
- Duracao total por pagina.
- Pausas curtas entre secoes.
- Scroll com easing, evitando movimento robotico.
- Esperar animacoes carregarem antes de continuar.

Comportamento inicial:

1. Abrir a pagina.
2. Esperar carregamento.
3. Esperar mais 2 segundos.
4. Iniciar scroll suave.
5. Rolar ate o final da pagina.
6. Esperar 2 segundos no final.
7. Encerrar a gravacao daquela pagina.

## 11. Paginas Secundarias

O app deve ter uma area onde o usuario pode adicionar outros links manualmente.

Exemplo:

- Principal
- Sobre
- Servicos
- Produtos
- Contato

Cada link vira um capitulo do video. No futuro, o sistema pode tentar detectar links importantes automaticamente, mas no MVP o usuario informa os links para manter controle e evitar erros.

## 12. Interface Do App

### Tela Principal

Campos:

- URL principal.
- Lista de URLs secundarias.
- Pasta de saida.
- Nome do arquivo.
- Modo de captura: desktop ou mobile.
- Preset visual.
- Velocidade do scroll.
- FPS.
- Qualidade.

Botoes:

- Adicionar pagina.
- Remover pagina.
- Gerar video.
- Abrir pasta.

Status:

- Validando links.
- Abrindo navegador.
- Gravando pagina 1 de 3.
- Processando video.
- Exportando.
- Concluido.

## 13. Arquitetura Sugerida

```text
site-story-recorder/
  apps/
    desktop/
      src/
        main/
        renderer/
        preload/
  packages/
    recorder/
      src/
        browser.ts
        scroll.ts
        capture.ts
    video/
      src/
        ffmpeg.ts
        compose.ts
        presets.ts
    shared/
      src/
        types.ts
        validation.ts
  docs/
    IDEIA_E_PLANO_DO_PRODUTO.md
    MVP.md
    ROADMAP.md
  README.md
```

## 14. Modulos Principais

### Recorder

Responsavel por:

- Abrir o site.
- Configurar viewport desktop ou mobile.
- Esperar carregamento.
- Fazer scroll.
- Capturar video ou frames.
- Retornar arquivos brutos.

### Video

Responsavel por:

- Criar canvas vertical.
- Posicionar captura do site.
- Adicionar fundo.
- Adicionar moldura.
- Concatenar paginas.
- Exportar MP4.

### Desktop

Responsavel por:

- Interface do usuario.
- Configuracoes.
- Comunicacao com processos locais.
- Exibir progresso.
- Salvar projetos.

## 15. MVP De Desenvolvimento

### Etapa 1: Prototipo CLI

Antes do app bonito, criar um comando simples:

```bash
site-recorder --url https://exemplo.com --output video.mp4
```

Objetivo:

- Validar automacao.
- Validar scroll.
- Validar exportacao.
- Provar que o video final funciona.

### Etapa 2: Composicao Vertical

Criar o video final 1080 x 1920 com o site no modo escolhido pelo usuario: desktop ou mobile.

### Etapa 3: Interface Desktop

Criar app com tela simples para controlar tudo sem terminal.

### Etapa 4: Polimento

Adicionar presets, estados de erro, progresso, documentacao e instalador `.exe`.

## 16. Roadmap

### Versao 0.1

- CLI funcional.
- Uma URL.
- Scroll automatico.
- Exportacao MP4.

### Versao 0.2

- Video vertical 1080 x 1920.
- Moldura de navegador.
- Fundo visual simples.
- Ajuste de velocidade.
- Escolha entre captura desktop e mobile.

### Versao 0.3

- Multiplas URLs.
- Concatenacao das paginas.
- Nome automatico do video.

### Versao 0.4

- Interface desktop inicial.
- Barra de progresso.
- Pasta de saida.

### Versao 1.0

- App completo para Windows.
- Geracao de `.exe`.
- Presets visuais.
- Documentacao completa.
- README forte para GitHub.
- Exemplos de videos.

## 17. Estrategia Para GitHub

Para rankear bem e atrair usuarios/contribuidores:

- Nome claro e memoravel.
- README com GIF ou video demonstrativo.
- Explicacao direta do problema.
- Instalacao simples.
- Screenshots do app.
- Exemplos de antes/depois.
- Roadmap publico.
- Issues com labels.
- Guia de contribuicao.
- Licenca open source.
- Releases com `.exe`.
- Topicos do GitHub:
  - `screen-recorder`
  - `website-recorder`
  - `playwright`
  - `ffmpeg`
  - `electron`
  - `vertical-video`
  - `stories`
  - `reels`
  - `open-source`

## 18. Nome Do Projeto

Opcoes:

- Site Story Recorder
- StorySite
- Web2Story
- ScrollShot Studio
- SiteReel
- StoryCapture
- WebStory Recorder
- Vertical Site Recorder
- CineScroll
- ScrollReel

Nome recomendado inicial: **Site Story Recorder**.

Motivo: e direto, facil de entender e bom para busca no GitHub.

## 19. Riscos E Cuidados

- Alguns sites podem bloquear automacao.
- Sites muito pesados podem exigir mais tempo.
- Animacoes podem depender de interacoes ou scroll especifico.
- Videos longos podem gerar arquivos grandes.
- FFmpeg precisa estar instalado ou empacotado junto.
- Captura com qualidade alta pode consumir CPU/GPU.
- Sites com login nao devem ser foco inicial.
- Conteudos com direitos autorais sao responsabilidade do usuario.

## 20. Principios Do Produto

- Simples para quem nao entende de tecnologia.
- Poderoso para quem quer ajustar detalhes.
- Resultado bonito por padrao.
- Sem custo recorrente.
- Transparente e open source.
- Feito para apresentar sites com orgulho.

## 21. Identidade Visual Do App/Site

A identidade visual do Site Story Recorder deve transmitir uma sensacao de software premium, tecnologico e extremamente refinado. A interface precisa parecer uma ferramenta profissional de alto nivel, com acabamento visual digno de produto usado por grandes empresas.

Importante: esta identidade visual se aplica ao nosso app, ao nosso site, ao README, a pagina do GitHub, screenshots, landing page e materiais de apresentacao do produto. Ela nao deve alterar a identidade visual dos sites gravados.

### Estilo

- Ultra minimalista.
- Futurista.
- Premium.
- Tecnologico.
- Dark mode como experiencia principal.
- Muito espaco em branco, mesmo dentro de uma interface escura.
- Hierarquia visual impecavel.
- Grid perfeito.
- Alto contraste.
- Elegancia acima de decoracao.
- Sensacao de software de bilhoes.

### Cores

Base visual:

- Preto profundo.
- Cinza grafite.
- Azul eletrico.
- Branco.
- Detalhes com glow azul.

Diretrizes:

- Evitar excesso de gradientes.
- Usar o azul eletrico apenas como acento, destaque e estado ativo.
- Manter fundos escuros limpos e sofisticados.
- Usar branco para textos principais com contraste forte.
- Usar cinzas para textos secundarios, divisorias e superficies.
- O glow azul deve ser controlado e refinado, nunca exagerado.

### Sensacao Desejada

A pessoa deve abrir o app e sentir:

- Precisao.
- Confianca.
- Tecnologia.
- Controle.
- Profissionalismo.
- Produto caro, mesmo sendo gratuito e open source.

### Aplicacao Na Interface

- Layout limpo, sem excesso de cards.
- Barras e paineis com alinhamento rigoroso.
- Botoes com estados claros.
- Tipografia moderna e objetiva.
- Icones simples e bem alinhados.
- Espacamentos consistentes.
- Componentes com bordas discretas.
- Cores usadas com intencao.
- Nada deve parecer amador, colorido demais ou generico.

### Relacao Com Os Videos Gerados

Os videos gerados devem preservar o visual original do site do usuario. O app nao deve aplicar identidade visual propria por cima do site de forma agressiva.

Permitido:

- Composicao vertical limpa.
- Enquadramento profissional.
- Movimento suave.
- Margens neutras quando necessario.
- Moldura discreta opcional.
- Captura desktop ou mobile, conforme escolha do usuario.

Evitar:

- Alterar cores do site gravado.
- Aplicar glow azul sobre o conteudo do usuario.
- Forcar dark mode no site capturado.
- Colocar elementos visuais da nossa marca por cima da gravacao.
- Usar identidade visual do app como filtro do video.

## 22. Proximo Passo

O proximo documento deve ser o escopo tecnico do MVP, definindo exatamente:

- Tecnologias escolhidas.
- Comandos de instalacao.
- Estrutura inicial do repositorio.
- Primeiro fluxo CLI.
- Como o Playwright vai capturar o site.
- Como escolher viewport desktop ou mobile.
- Como o FFmpeg vai montar o video vertical.
- Checklist de desenvolvimento para Claude Code + VSCode.
