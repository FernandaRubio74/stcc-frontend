import { useId } from 'react';
import { DiagramCanvas } from '../../../components/DiagramCanvas';

interface ErDiagramProps {
  diagram: string | null;
}

/**
 * STCC-114 (T-022.1): renderizado read-only del diagrama ER a partir del
 * string Mermaid que ya genera el backend (T-019.2) - este componente no
 * recalcula nada, solo lo pinta.
 *
 * El render en si lo hace DiagramCanvas, compartido con los demas
 * diagramas. Antes esto era un div con `overflow-x: auto`: alcanzaba para
 * un modelo de tres entidades, pero uno de diez sale mas ancho que la
 * pantalla y la unica forma de verlo entero era achicar el navegador. Ahora
 * tiene zoom, pan y descarga.
 */
export function ErDiagram({ diagram }: ErDiagramProps) {
  // useId en vez de Math.random: un id estable evita que mermaid vuelva a
  // renderizar por un id nuevo en cada pasada de React.
  const id = useId().replace(/:/g, '');

  if (!diagram) {
    return <p className="text-body-sm text-on-surface-variant">Todavía no hay un diagrama generado.</p>;
  }

  return (
    <div data-testid="er-diagram">
      <DiagramCanvas
        diagram={diagram}
        id={`er-diagram-${id}`}
        downloadName="modelo-de-datos"
        legend={[
          { label: 'PK', description: 'clave primaria' },
          { label: 'FK', description: 'clave foránea' },
          { label: 'UK', description: 'valor único' },
          { label: '||--o{', description: 'uno a muchos' },
        ]}
      />
    </div>
  );
}
