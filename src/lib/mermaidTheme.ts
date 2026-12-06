import mermaid from 'mermaid';

/**
 * Tema compartido por todos los diagramas mermaid de la app (ER, mapa de
 * pantallas, arquitectura, documentos). Antes cada pantalla llamaba a
 * `mermaid.initialize` por su cuenta: con mas de un modulo haciendolo, la
 * ultima llamada en orden de carga pisaba la config de las demas sin que
 * nadie lo notara. Se centraliza en un solo lugar.
 *
 * El tema seguia FIJO en oscuro, asi que en modo claro los diagramas se
 * veian como un rectangulo oscuro pegado en medio de la pagina. Ahora sigue
 * la preferencia del sistema, igual que el resto de la app.
 */

/** Paletas alineadas con los tokens de la app. */
const CLARO = {
  background: '#ffffff',
  primaryColor: '#eef1fb',
  primaryTextColor: '#1a1d23',
  primaryBorderColor: '#3b4fa8',
  lineColor: '#5a616e',
  secondaryColor: '#f1f3f7',
  tertiaryColor: '#f7f8fa',
};

const OSCURO = {
  background: '#102034',
  primaryColor: '#1b2b3f',
  primaryTextColor: '#d3e4fe',
  primaryBorderColor: '#c3c0ff',
  lineColor: '#918fa1',
  secondaryColor: '#102034',
  tertiaryColor: '#0b1c30',
};

function prefiereOscuro() {
  // `matchMedia` no existe en jsdom sin mock: se asume claro, que es el
  // default razonable y evita que los tests dependan del entorno.
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-color-scheme: dark)').matches
    : false;
}

/** Tema con el que se inicializo, para poder reinicializar si cambia. */
let temaActual: 'dark' | 'default' | null = null;

export function ensureMermaidInitialized() {
  const oscuro = prefiereOscuro();
  const tema = oscuro ? 'dark' : 'default';

  // Se reinicializa solo si el tema cambio: `initialize` es idempotente
  // pero no gratis, y llamarlo en cada render de cada diagrama se nota.
  if (temaActual === tema) return;

  mermaid.initialize({
    startOnLoad: false,
    theme: tema,
    themeVariables: oscuro ? OSCURO : CLARO,
  });
  temaActual = tema;
}

/** Para tests: olvida el tema inicializado. */
export function resetMermaidTheme() {
  temaActual = null;
}
