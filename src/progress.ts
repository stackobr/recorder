/**
 * Relato de progresso da gravacao.
 *
 * O motor nao escreve direto no terminal: ele informa o progresso por aqui.
 * Assim a CLI mostra no console e a interface grafica mostra na barra de
 * progresso, sem duplicar a logica de gravacao.
 */

/** Etapas do processo, na ordem em que acontecem. */
export type ProgressStage =
  | 'starting'
  | 'opening'
  | 'waiting'
  | 'scrolling'
  | 'finishing'
  | 'composing'
  | 'done';

export interface ProgressEvent {
  /** Etapa atual. */
  stage: ProgressStage;
  /** Mensagem legivel para mostrar ao usuario. */
  message: string;
  /** Progresso de 0 a 100, quando pode ser estimado. */
  percent?: number;
  /** Detalhe secundario, como dimensoes ou duracao. */
  detail?: string;
}

/** Funcao que recebe os eventos de progresso. */
export type ProgressReporter = (event: ProgressEvent) => void;

/** Reporter que ignora tudo, usado quando ninguem esta ouvindo. */
export const silentReporter: ProgressReporter = () => {};

/**
 * Peso de cada etapa no progresso total.
 *
 * A gravacao domina o tempo, entao ela ocupa a maior parte da barra. Sem isso
 * a barra ficaria parada durante o scroll e pularia no fim.
 */
export const STAGE_WEIGHTS: Record<ProgressStage, number> = {
  starting: 0,
  opening: 5,
  waiting: 10,
  scrolling: 15,
  finishing: 80,
  composing: 85,
  done: 100,
};
