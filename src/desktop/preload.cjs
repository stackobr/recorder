// Ponte segura entre a interface e o processo principal.
//
// A interface nao tem acesso ao Node nem ao Electron: ela so enxerga as
// funcoes expostas aqui. Isso evita que uma pagina consiga ler arquivos ou
// executar comandos no computador do usuario.
//
// Este arquivo e CommonJS porque o preload do Electron nao roda como modulo.

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  /** Valores padrao para preencher o formulario ao abrir o app. */
  getDefaults: () => ipcRenderer.invoke('app:defaults'),

  /** Abre o seletor de pasta do sistema. Retorna null se cancelado. */
  chooseFolder: () => ipcRenderer.invoke('app:choose-folder'),

  /** Abre uma pasta no explorador de arquivos. */
  openFolder: (folder) => ipcRenderer.invoke('app:open-folder', folder),

  /** Abre um arquivo no player padrao do sistema. */
  openFile: (file) => ipcRenderer.invoke('app:open-file', file),

  /** Inicia uma gravacao. Resolve com o resultado ou com o erro tratado. */
  record: (values) => ipcRenderer.invoke('app:record', values),

  /**
   * Escuta o progresso da gravacao.
   *
   * @returns Uma funcao que cancela a escuta.
   */
  onProgress: (callback) => {
    const listener = (_event, progress) => callback(progress);
    ipcRenderer.on('app:progress', listener);
    return () => ipcRenderer.removeListener('app:progress', listener);
  },
});
