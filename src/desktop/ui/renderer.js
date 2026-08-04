// Logica da interface.
//
// Este arquivo roda isolado do Node: tudo que toca o sistema passa pelo
// objeto `api`, exposto pelo preload.

const el = (id) => document.getElementById(id);

const urlInput = el('url');
const folderInput = el('folder');
const generateButton = el('generate');
const chooseFolderButton = el('choose-folder');

const statusIdle = el('status-idle');
const statusActive = el('status-active');
const statusDone = el('status-done');
const statusError = el('status-error');

const progressBar = el('progress-bar');
const progressMessage = el('progress-message');
const progressDetail = el('progress-detail');

/** Modo de captura selecionado. */
let selectedMode = 'desktop';

/** Ultimo video gerado, usado pelos botoes de abrir. */
let lastResult = null;

/** Mostra apenas um dos blocos de status. */
function showStatus(which) {
  for (const [name, node] of Object.entries({
    idle: statusIdle,
    active: statusActive,
    done: statusDone,
    error: statusError,
  })) {
    node.classList.toggle('is-hidden', name !== which);
  }
}

/** Alterna entre os modos desktop e mobile. */
function selectMode(mode) {
  selectedMode = mode;

  for (const segment of document.querySelectorAll('.segment')) {
    const isActive = segment.dataset.mode === mode;
    segment.classList.toggle('is-active', isActive);
    segment.setAttribute('aria-checked', String(isActive));
  }
}

for (const segment of document.querySelectorAll('.segment')) {
  segment.addEventListener('click', () => selectMode(segment.dataset.mode));
}

/** Preenche o formulario com os valores padrao ao abrir o app. */
async function loadDefaults() {
  const defaults = await window.api.getDefaults();
  folderInput.value = defaults.outputFolder;
  selectMode(defaults.mode);
}

chooseFolderButton.addEventListener('click', async () => {
  const folder = await window.api.chooseFolder();
  if (folder) folderInput.value = folder;
});

el('open-folder').addEventListener('click', () => {
  if (lastResult) window.api.openFolder(lastResult.folder);
});

el('open-file').addEventListener('click', () => {
  if (lastResult) window.api.openFile(lastResult.output);
});

// Enter no campo de URL inicia a gravacao.
urlInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') generateButton.click();
});

/**
 * Ordem das etapas mostradas na interface.
 *
 * O motor emite etapas mais detalhadas; aqui elas sao agrupadas nas quatro
 * que fazem sentido para quem esta assistindo.
 */
const STEP_ORDER = ['opening', 'waiting', 'scrolling', 'composing'];

/** Marca a etapa atual como ativa e as anteriores como concluidas. */
function updateSteps(stage) {
  // 'starting' ainda nao tem etapa; 'finishing' pertence a gravacao.
  const normalized = stage === 'finishing' ? 'scrolling' : stage;
  const currentIndex = STEP_ORDER.indexOf(normalized);
  if (currentIndex === -1) return;

  for (const node of document.querySelectorAll('.step')) {
    const index = STEP_ORDER.indexOf(node.dataset.step);
    node.classList.toggle('is-active', index === currentIndex);
    node.classList.toggle('is-done', index < currentIndex);
  }
}

// Atualiza a barra conforme o motor informa o progresso.
window.api.onProgress((progress) => {
  if (typeof progress.percent === 'number') {
    progressBar.style.width = `${progress.percent}%`;
    el('progress-percent').textContent = `${progress.percent}%`;
  }
  progressMessage.textContent = progress.message;
  progressDetail.textContent = progress.detail ?? '';
  updateSteps(progress.stage);
});

generateButton.addEventListener('click', async () => {
  const url = urlInput.value.trim();

  if (!url) {
    showStatus('error');
    el('error-message').textContent = 'Informe o link do site.';
    el('error-hint').textContent = 'Exemplo: https://seusite.com';
    urlInput.focus();
    return;
  }

  // Trava o formulario para evitar duas gravacoes ao mesmo tempo.
  generateButton.disabled = true;
  generateButton.textContent = 'Gravando...';
  chooseFolderButton.disabled = true;

  progressBar.style.width = '0%';
  el('progress-percent').textContent = '0%';
  progressMessage.textContent = 'Preparando...';
  progressDetail.textContent = '';

  // Zera as etapas de uma gravacao anterior.
  for (const node of document.querySelectorAll('.step')) {
    node.classList.remove('is-active', 'is-done');
  }

  showStatus('active');

  try {
    // Velocidade, FPS e duracao sao fixos: o motor usa sempre a melhor
    // configuracao, entao a interface nao precisa perguntar.
    const response = await window.api.record({
      url,
      mode: selectedMode,
      outputFolder: folderInput.value,
    });

    if (response.ok) {
      lastResult = response.result;
      const { width, height, duration } = response.result;

      // Todas as etapas concluidas.
      for (const node of document.querySelectorAll('.step')) {
        node.classList.remove('is-active');
        node.classList.add('is-done');
      }

      showStatus('done');
      el('done-message').textContent = 'Video pronto.';
      el('done-detail').textContent =
        `${width} x ${height} | ${duration.toFixed(1)}s\n${response.result.output}`;
    } else {
      showStatus('error');
      el('error-message').textContent = response.message;
      el('error-hint').textContent = response.hint ?? '';
    }
  } catch (error) {
    showStatus('error');
    el('error-message').textContent = 'Nao foi possivel concluir a gravacao.';
    el('error-hint').textContent = String(error);
  } finally {
    generateButton.disabled = false;
    generateButton.textContent = 'Gerar video';
    chooseFolderButton.disabled = false;
  }
});

loadDefaults();
