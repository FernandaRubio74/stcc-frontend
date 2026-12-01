import { describe, expect, it } from 'vitest';
import mermaid from 'mermaid';

/**
 * Valida contra el parser REAL de mermaid los diagramas que genera el
 * backend (`src/modules/screens/flowchart.js`).
 *
 * Existe porque ya nos mordio: el generador del ERD produjo durante un
 * tiempo un diagrama que parecia correcto y que mermaid rechazaba con
 * "Expecting 'ATTRIBUTE_WORD'", y el usuario solo veia "no se pudo
 * renderizar". Un test que arma el diagrama a mano no detecta eso; solo lo
 * detecta pasarlo por el parser.
 *
 * Vive en el frontend porque es donde mermaid esta instalado y donde hay un
 * DOM (jsdom): mermaid no parsea sin uno.
 */

const FLOWCHART_CON_SUBGRAPHS = `flowchart TD
  Sin_seccion["Sin seccion"]
  subgraph Operacion["Operacion"]
    Envios_del_dia["Envios del dia<br/>Repartidor, Administrador"]
    Alta_de_envio["Alta de envio<br/>Administrador"]
  end
  subgraph Reportes["Reportes"]
    Reporte_mensual["Reporte mensual"]
  end
  Envios_del_dia -->|"Crear envio (nuevo)"| Alta_de_envio`;

describe('diagrama de navegacion', () => {
  it('mermaid parsea el flowchart con subgraphs, roles y etiquetas', async () => {
    await expect(mermaid.parse(FLOWCHART_CON_SUBGRAPHS)).resolves.toBeTruthy();
  });

  // El caso que rompio en pruebas manuales reales: un parentesis dentro de
  // la etiqueta de una arista. Mermaid lo interpreta como el inicio de otra
  // forma de nodo salvo que el texto vaya entre comillas.
  it('tolera parentesis en la etiqueta de una arista', async () => {
    const diagrama = `flowchart TD
  A["A"]
  B["B"]
  A -->|"Ver etiquetas (envio cerrado)"| B`;

    await expect(mermaid.parse(diagrama)).resolves.toBeTruthy();
  });

  it('tolera un nombre de pantalla con caracteres especiales', async () => {
    const diagrama = `flowchart TD
  Panel_del_Dueno["Panel del Dueño / Metricas"]
  Otra["Otra"]
  Panel_del_Dueno --> Otra`;

    await expect(mermaid.parse(diagrama)).resolves.toBeTruthy();
  });

  it('un diagrama sin subgraphs sigue siendo valido', async () => {
    const diagrama = `flowchart TD
  A["Una sola"]`;

    await expect(mermaid.parse(diagrama)).resolves.toBeTruthy();
  });
});
