/**
 * Tope de caracteres de los dos chats de la aplicacion.
 *
 * Tiene que coincidir con el backend, que es quien lo impone de verdad:
 * - `common/dto/refine.dto.js` (MAX_INSTRUCTION_CHARS) para "Ajustar con IA"
 *   de cada etapa.
 * - `common/dto/definition.dto.js` para el chat del wizard de Definicion.
 *
 * Existe para que el aviso llegue ANTES de mandar el mensaje. Sin esto el
 * usuario escribia una instruccion larga, la enviaba, y recibia un 400 con
 * el texto "Datos invalidos", que no dice nada sobre el largo.
 */
export const MAX_CHAT_CHARS = 4000;

/**
 * A partir de cuantos caracteres se le muestra el contador.
 *
 * Mostrarlo siempre es ruido en un campo donde el mensaje tipico tiene dos
 * lineas; mostrarlo solo al llegar al tope es tarde.
 */
export const CHAT_COUNTER_THRESHOLD = Math.round(MAX_CHAT_CHARS * 0.8);

/** Texto del contador, o null si todavia no corresponde mostrarlo. */
export function chatCounterLabel(length: number): string | null {
  if (length < CHAT_COUNTER_THRESHOLD) return null;
  if (length >= MAX_CHAT_CHARS) {
    return `Llegaste al maximo de ${MAX_CHAT_CHARS} caracteres. Acorta el mensaje o mandalo en partes.`;
  }
  return `${length} de ${MAX_CHAT_CHARS} caracteres`;
}
