/**
 * Declaracao de tipos para `ffprobe-static`, que nao publica tipos proprios.
 */
declare module 'ffprobe-static' {
  const ffprobe: {
    /** Caminho absoluto do binario do FFprobe para a plataforma atual. */
    path: string;
  };
  export default ffprobe;
}
