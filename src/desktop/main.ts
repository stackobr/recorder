import { app, BrowserWindow, dialog, ipcMain, shell } from 'electron';
import path from 'node:path';
import { bundledBrowsersPath } from '../utils/runtimePaths.js';
import { record } from '../record.js';

/*
 * Aponta o Playwright para o navegador embutido no app.
 *
 * Precisa acontecer antes de qualquer uso do Playwright: a variavel e lida
 * quando o modulo procura o Chromium. Sem isso, o app instalado tentaria usar
 * a pasta do Playwright na maquina do desenvolvedor, que nao existe no
 * computador do usuario.
 */
const browsersPath = bundledBrowsersPath();
if (browsersPath) {
  process.env['PLAYWRIGHT_BROWSERS_PATH'] = browsersPath;
}
import { DEFAULTS, buildRecordOptions, type FormValues } from '../options.js';
import type { ProgressEvent } from '../progress.js';
import { AppError, describeError } from '../utils/errors.js';
import { OUTPUT_DIR } from '../utils/paths.js';

/** Janela principal do app. */
let mainWindow: BrowserWindow | null = null;

/** Impede duas gravacoes simultaneas, que brigariam pelos mesmos recursos. */
let isRecording = false;

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1120,
    height: 760,
    minWidth: 940,
    minHeight: 660,
    // Combina com o fundo da interface, evitando um flash branco ao abrir.
    backgroundColor: '#08080C',
    show: false,
    autoHideMenuBar: true,
    // Icone da janela e da barra de tarefas.
    icon: path.join(__dirname, '..', '..', 'assets', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      // A interface nao tem acesso direto ao Node: tudo passa pelo preload.
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.loadFile(path.join(__dirname, 'ui', 'index.html'));

  // So mostra a janela quando a interface estiver pronta para desenhar.
  mainWindow.once('ready-to-show', () => mainWindow?.show());

  // Links externos abrem no navegador do sistema, nunca dentro do app.
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    void shell.openExternal(url);
    return { action: 'deny' };
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

/** Valores padrao usados para preencher o formulario ao abrir o app. */
ipcMain.handle('app:defaults', () => ({
  ...DEFAULTS,
  outputFolder: OUTPUT_DIR,
}));

/** Abre o seletor de pasta do sistema. */
ipcMain.handle('app:choose-folder', async (): Promise<string | null> => {
  if (!mainWindow) return null;

  const result = await dialog.showOpenDialog(mainWindow, {
    title: 'Escolha a pasta onde salvar os videos',
    properties: ['openDirectory', 'createDirectory'],
  });

  return result.canceled ? null : (result.filePaths[0] ?? null);
});

/** Abre uma pasta no explorador de arquivos do sistema. */
ipcMain.handle('app:open-folder', async (_event, folder: string) => {
  await shell.openPath(folder);
});

/** Abre um arquivo no player padrao do sistema. */
ipcMain.handle('app:open-file', async (_event, file: string) => {
  await shell.openPath(file);
});

/**
 * Executa uma gravacao e transmite o progresso para a interface.
 *
 * Os erros sao devolvidos como resultado, e nao lancados, para que a interface
 * possa mostrar uma mensagem amigavel em vez de quebrar.
 */
ipcMain.handle('app:record', async (event, values: FormValues) => {
  if (isRecording) {
    return {
      ok: false as const,
      message: 'Ja existe uma gravacao em andamento.',
      hint: 'Aguarde a gravacao atual terminar antes de iniciar outra.',
    };
  }

  isRecording = true;

  try {
    const options = await buildRecordOptions(values);

    const result = await record(options, (progress: ProgressEvent) => {
      // O canal pode estar fechado se a janela foi encerrada no meio.
      if (!event.sender.isDestroyed()) {
        event.sender.send('app:progress', progress);
      }
    });

    return { ok: true as const, result };
  } catch (error) {
    if (error instanceof AppError) {
      return {
        ok: false as const,
        message: error.message,
        ...(error.hint ? { hint: error.hint } : {}),
      };
    }

    return {
      ok: false as const,
      message: `Erro inesperado: ${describeError(error)}`,
      hint: 'Se o problema continuar, tente novamente com outro site.',
    };
  } finally {
    isRecording = false;
  }
});
