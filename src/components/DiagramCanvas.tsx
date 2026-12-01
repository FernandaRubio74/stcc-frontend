import { useEffect, useRef, useState } from 'react';
import mermaid from 'mermaid';
import { Button } from './Button';
import { Alert } from './Alert';
import { Skeleton } from './Skeleton';
import { Icon } from './icons';
import { ensureMermaidInitialized } from '../lib/mermaidTheme';

/**
 * Lienzo compartido por TODOS los diagramas de la app: ER del modelo de
 * datos, mapa de navegacion, arquitectura y los de los documentos.
 *
 * Antes cada pantalla renderizaba su mermaid a mano dentro de un div con
 * `overflow-x: auto`. Eso alcanzaba para un diagrama chico, pero un modelo
 * de datos de diez entidades sale mas ancho que la pantalla y la unica
 * forma de verlo entero era achicar el navegador. Aca se agrega zoom, pan y
 * descarga, y se hace una sola vez en vez de tres.
 *
 * El zoom se aplica con un `transform: scale` sobre el SVG, no regenerando
 * el diagrama: mermaid tarda decenas de milisegundos y re-renderizar en
 * cada paso de zoom se siente pesado.
 */

const ZOOM_MIN = 0.4;
const ZOOM_MAX = 3;
const ZOOM_PASO = 0.2;

interface Props {
  /** Codigo mermaid. */
  diagram: string;
  /** Identificador unico y estable para el render de mermaid. */
  id: string;
  /** Nombre base del archivo al descargar, sin extension. */
  downloadName?: string;
  /** Items de leyenda: que significa cada forma o color del diagrama. */
  legend?: { label: string; description: string }[];
  className?: string;
}

export function DiagramCanvas({ diagram, id, downloadName = 'diagrama', legend, className = '' }: Props) {
  const contenedorRef = useRef<HTMLDivElement | null>(null);
  const [svg, setSvg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const arrastre = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    let vigente = true;

    async function render() {
      setError(null);
      setSvg(null);
      try {
        ensureMermaidInitialized();
        const { svg: generado } = await mermaid.render(id, diagram);
        if (vigente) setSvg(generado);
      } catch (err) {
        // El mensaje de mermaid es tecnico pero concreto (dice la linea),
        // asi que se muestra: es mas util que "no se pudo renderizar".
        if (vigente) setError(err instanceof Error ? err.message : 'No se pudo generar el diagrama');
      }
    }

    render();
    return () => {
      vigente = false;
    };
  }, [diagram, id]);

  function ajustarZoom(delta: number) {
    setZoom((actual) => Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Number((actual + delta).toFixed(2)))));
  }

  function reiniciar() {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }

  function alPresionar(event: React.MouseEvent) {
    arrastre.current = { x: event.clientX - pan.x, y: event.clientY - pan.y };
  }

  function alMover(event: React.MouseEvent) {
    if (!arrastre.current) return;
    setPan({ x: event.clientX - arrastre.current.x, y: event.clientY - arrastre.current.y });
  }

  function soltar() {
    arrastre.current = null;
  }

  function descargarSvg() {
    if (!svg) return;
    descargar(new Blob([svg], { type: 'image/svg+xml' }), `${downloadName}.svg`);
  }

  /**
   * PNG: se dibuja el SVG en un canvas. El SVG se pasa por data URL en vez
   * de blob URL porque un blob URL "contamina" el canvas en algunos
   * navegadores y despues `toBlob` falla por seguridad.
   */
  function descargarPng() {
    if (!svg) return;
    const imagen = new Image();
    const datos = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

    imagen.onload = () => {
      const canvas = document.createElement('canvas');
      // 2x para que no se vea borroso al pegarlo en una presentacion.
      canvas.width = imagen.width * 2;
      canvas.height = imagen.height * 2;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.scale(2, 2);
      ctx.drawImage(imagen, 0, 0);
      canvas.toBlob((blob) => blob && descargar(blob, `${downloadName}.png`));
    };
    imagen.src = datos;
  }

  function descargar(blob: Blob, nombre: string) {
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = nombre;
    enlace.click();
    URL.revokeObjectURL(url);
  }

  if (error) {
    return (
      <Alert tone="danger">
        No se pudo renderizar el diagrama. {error}
      </Alert>
    );
  }

  return (
    <div className={`flex flex-col gap-2 ${className}`} data-testid="diagram-canvas">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <Button variant="secondary" size="sm" onClick={() => ajustarZoom(-ZOOM_PASO)} aria-label="Alejar">
            <Icon name="remove" className="text-[16px]" />
          </Button>
          <span className="min-w-[48px] text-center text-label-sm tabular-nums text-on-surface-variant">
            {Math.round(zoom * 100)}%
          </span>
          <Button variant="secondary" size="sm" onClick={() => ajustarZoom(ZOOM_PASO)} aria-label="Acercar">
            <Icon name="add" className="text-[16px]" />
          </Button>
          <Button variant="secondary" size="sm" onClick={reiniciar}>
            Restablecer
          </Button>
        </div>

        <div className="flex items-center gap-1">
          <Button variant="secondary" size="sm" onClick={descargarSvg} disabled={!svg}>
            SVG
          </Button>
          <Button variant="secondary" size="sm" onClick={descargarPng} disabled={!svg}>
            PNG
          </Button>
        </div>
      </div>

      <div
        ref={contenedorRef}
        className="relative overflow-hidden rounded-control border border-outline-variant bg-surface-container-lowest"
        style={{ cursor: arrastre.current ? 'grabbing' : 'grab', minHeight: 240 }}
        onMouseDown={alPresionar}
        onMouseMove={alMover}
        onMouseUp={soltar}
        onMouseLeave={soltar}
      >
        {!svg && <Skeleton variant="block" className="h-60 w-full" />}
        {svg && (
          <div
            // El transform hace el zoom y el pan sin volver a correr
            // mermaid, que tarda decenas de milisegundos por render.
            style={{
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
              transformOrigin: '0 0',
              transition: arrastre.current ? 'none' : 'transform 120ms ease-out',
            }}
            dangerouslySetInnerHTML={{ __html: svg }}
          />
        )}
      </div>

      {legend && legend.length > 0 && (
        <ul className="flex flex-wrap gap-x-4 gap-y-1">
          {legend.map((item) => (
            <li key={item.label} className="text-label-sm text-on-surface-variant">
              <span className="font-medium text-on-surface">{item.label}:</span> {item.description}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
