import { useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Button } from '../../../components/Button';
import { Card } from '../../../components/Card';
import { Alert } from '../../../components/Alert';
import { Skeleton } from '../../../components/Skeleton';
import { Badge } from '../../../components/Badge';
import { Icon } from '../../../components/icons';
import { useAuth } from '../../../hooks/useAuth';
import { downloadMockupBundle, getMockupCatalog, getScreenMockup } from '../../../services/screensService';
import type { MockupScreenSummary, MockupState, MockupViewport } from '../../../types/screens';

/**
 * Galeria de maquetas de alta fidelidad.
 *
 * El HTML lo genera el renderizador deterministico del backend y se inyecta
 * con `srcDoc` en un iframe con `sandbox` vacio. Dos razones para srcDoc en
 * vez de apuntar `src` al endpoint:
 *
 * 1. La sesion es un bearer token y un iframe no puede mandar cabeceras, asi
 *    que `src` llegaria sin Authorization y daria 401.
 * 2. `srcDoc` con `sandbox=""` deja el documento en un origen opaco, sin
 *    scripts, sin formularios y sin acceso al documento padre. Es la capa de
 *    aislamiento del lado del cliente que acompania a la CSP que ya trae el
 *    propio HTML.
 */

const VIEWPORTS: { value: MockupViewport; label: string; icon: string }[] = [
  { value: 'desktop', label: 'Escritorio', icon: 'desktop_windows' },
  { value: 'mobile', label: 'Móvil', icon: 'smartphone' },
];

const STATES: { value: MockupState; label: string }[] = [
  { value: 'normal', label: 'Con datos' },
  { value: 'loading', label: 'Cargando' },
  { value: 'empty', label: 'Vacío' },
  { value: 'error', label: 'Error' },
];

/** Alto del iframe por viewport: suficiente para ver la pantalla sin scroll interno. */
const FRAME_HEIGHT: Record<MockupViewport, number> = { desktop: 720, mobile: 760 };

/** Mismo alto, como clase: Skeleton no acepta `style`. */
const FRAME_CLASS: Record<MockupViewport, string> = { desktop: 'h-[720px]', mobile: 'h-[760px]' };

interface MockupFrameProps {
  projectId: string;
  screen: MockupScreenSummary;
  viewport: MockupViewport;
  state: MockupState;
  role: string | null;
  onNavigate: (screenName: string) => void;
}

function MockupFrame({ projectId, screen, viewport, state, role, onNavigate }: MockupFrameProps) {
  const { token } = useAuth();

  const query = useQuery({
    // El slug y las opciones forman la clave: cambiar de viewport o de estado
    // trae otra maqueta, y react-query cachea cada combinacion por separado.
    queryKey: ['project', projectId, 'mockup', screen.slug, viewport, state, role],
    queryFn: () => getScreenMockup(projectId, screen.slug, { viewport, state, role }, token as string),
    enabled: Boolean(token),
  });

  if (query.isPending) {
    return <Skeleton variant="block" className={`w-full ${FRAME_CLASS[viewport]}`} />;
  }

  if (query.isError) {
    return (
      <Alert tone="danger" onRetry={() => query.refetch()}>
        No se pudo cargar la maqueta: {(query.error as Error).message}
      </Alert>
    );
  }

  return (
    <div className="space-y-3">
      <div
        className={`overflow-hidden rounded-control border border-outline-variant bg-surface-container-lowest ${
          viewport === 'mobile' ? 'mx-auto w-[390px] max-w-full' : 'w-full'
        }`}
      >
        <iframe
          // sandbox="" (vacio) revoca TODO: scripts, formularios, popups y
          // acceso al padre. El HTML no necesita nada de eso.
          sandbox=""
          srcDoc={query.data}
          title={`Maqueta de ${screen.name} en ${viewport}`}
          data-testid={`mockup-frame-${screen.slug}`}
          className="block w-full border-0"
          style={{ height: FRAME_HEIGHT[viewport] }}
        />
      </div>

      {screen.navigatesTo.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-label-sm text-on-surface-variant">Desde acá se navega a:</span>
          {screen.navigatesTo.map((destino) => (
            <Button key={destino} variant="secondary" size="sm" onClick={() => onNavigate(destino)}>
              {destino}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}

interface MockupGalleryProps {
  projectId: string;
  /** Regenera el mapa pidiendo maquetado de alta fidelidad. */
  onRegenerate?: () => void;
  isRegenerating?: boolean;
}

export function MockupGallery({ projectId, onRegenerate, isRegenerating = false }: MockupGalleryProps) {
  const { token } = useAuth();
  const [viewport, setViewport] = useState<MockupViewport>('desktop');
  const [state, setState] = useState<MockupState>('normal');
  const [role, setRole] = useState<string | null>(null);
  const [activeSlug, setActiveSlug] = useState<string | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);

  const catalog = useQuery({
    queryKey: ['project', projectId, 'mockups'],
    queryFn: () => getMockupCatalog(projectId, token as string),
    enabled: Boolean(token),
  });

  const screens = catalog.data?.screens ?? [];

  const active = useMemo(
    () => screens.find((screen) => screen.slug === activeSlug) ?? screens[0] ?? null,
    [screens, activeSlug],
  );

  // Roles de dominio de todas las pantallas, sin repetir.
  const roles = useMemo(() => {
    const todos = screens.flatMap((screen) => screen.roles);
    return Array.from(new Set(todos)).sort();
  }, [screens]);

  const sinMaquetado = screens.filter((screen) => !screen.hasLayout).length;

  const descarga = useMutation({
    mutationFn: () => downloadMockupBundle(projectId, token as string),
    onSuccess: (blob) => {
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'genial-maquetas.zip';
      link.click();
      URL.revokeObjectURL(url);
    },
  });

  /** Navegar desde una accion de la maqueta: cambia de pantalla y sube la vista. */
  function navegarA(screenName: string) {
    const destino = screens.find((screen) => screen.name === screenName);
    if (!destino) return;
    setActiveSlug(destino.slug);
    // Llamada opcional: jsdom (y algunos webviews) no implementan
    // scrollIntoView, y navegar no deberia romperse por no poder desplazar.
    frameRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
  }

  useEffect(() => {
    // Si la version cambia (se regeneró el mapa), la pantalla activa puede
    // ya no existir: se vuelve a la primera en vez de quedar en blanco.
    if (activeSlug && screens.length > 0 && !screens.some((screen) => screen.slug === activeSlug)) {
      setActiveSlug(null);
    }
  }, [screens, activeSlug]);

  if (catalog.isPending) {
    return (
      <Card>
        <Skeleton className="h-6 w-48" />
        <Skeleton variant="block" className="mt-4 h-[480px] w-full" />
      </Card>
    );
  }

  if (catalog.isError) {
    return (
      <Alert tone="danger" onRetry={() => catalog.refetch()}>
        No se pudieron cargar las maquetas: {(catalog.error as Error).message}
      </Alert>
    );
  }

  if (screens.length === 0) {
    return null;
  }

  return (
    <div className="space-y-4" data-testid="mockup-gallery">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-title-sm font-semibold text-on-surface">Maquetas</h3>
          <p className="text-label-sm text-on-surface-variant">
            {screens.length} pantallas, navegables en escritorio y móvil.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => descarga.mutate()}
            loading={descarga.isPending}
          >
            <Icon name="download" className="text-[16px]" />
            Descargar todas
          </Button>
          {onRegenerate && sinMaquetado > 0 && (
            <Button variant="primary" size="sm" onClick={onRegenerate} loading={isRegenerating}>
              Regenerar con alta fidelidad
            </Button>
          )}
        </div>
      </div>

      {descarga.isError && (
        <Alert tone="danger">No se pudo descargar el paquete: {(descarga.error as Error).message}</Alert>
      )}

      {/* Aviso honesto: estas pantallas se ven simples porque no tienen
          maquetado, no porque la maqueta este mal. */}
      {sinMaquetado > 0 && (
        <Alert tone="info">
          {sinMaquetado === 1
            ? 'Una pantalla no tiene maquetado detallado, así que se dibuja a partir de sus elementos principales.'
            : `${sinMaquetado} pantallas no tienen maquetado detallado, así que se dibujan a partir de sus elementos principales.`}{' '}
          Regenerar el mapa pide el maquetado completo a la IA.
        </Alert>
      )}

      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-1 rounded-control border border-outline-variant p-1">
          {VIEWPORTS.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setViewport(option.value)}
              aria-pressed={viewport === option.value}
              className={`flex items-center gap-1.5 rounded-[6px] px-3 py-1.5 text-label-sm transition ${
                viewport === option.value
                  ? 'bg-primary text-on-primary'
                  : 'text-on-surface-variant hover:bg-surface-container-high'
              }`}
            >
              <Icon name={option.icon} className="text-[16px]" />
              {option.label}
            </button>
          ))}
        </div>

        <label className="flex items-center gap-2 text-label-sm text-on-surface-variant">
          Estado
          <select
            value={state}
            onChange={(event) => setState(event.target.value as MockupState)}
            className="rounded-control border border-outline-variant bg-surface px-2 py-1.5 text-label-sm text-on-surface"
          >
            {STATES.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        {roles.length > 0 && (
          <label className="flex items-center gap-2 text-label-sm text-on-surface-variant">
            Rol
            <select
              value={role ?? ''}
              onChange={(event) => setRole(event.target.value || null)}
              className="rounded-control border border-outline-variant bg-surface px-2 py-1.5 text-label-sm text-on-surface"
            >
              <option value="">Todos</option>
              {roles.map((nombre) => (
                <option key={nombre} value={nombre}>
                  {nombre}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {screens.map((screen) => (
          <button
            key={screen.slug}
            type="button"
            onClick={() => setActiveSlug(screen.slug)}
            aria-current={active?.slug === screen.slug}
            className={`flex items-center gap-2 rounded-control border px-3 py-2 text-label-sm transition ${
              active?.slug === screen.slug
                ? 'border-primary bg-primary-container/30 text-on-surface'
                : 'border-outline-variant text-on-surface-variant hover:bg-surface-container-high'
            }`}
          >
            {screen.name}
            {!screen.hasLayout && <Badge tone="neutral">simple</Badge>}
          </button>
        ))}
      </div>

      {active && (
        <div ref={frameRef}>
          <Card data-testid="screen-mockup">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h4 className="text-body-sm font-semibold text-on-surface">{active.name}</h4>
              <p className="text-label-sm text-on-surface-variant">{active.purpose}</p>
            </div>
            <div className="flex flex-wrap items-center gap-1">
              {active.roles.map((nombre) => (
                <Badge key={nombre} tone="info">
                  {nombre}
                </Badge>
              ))}
            </div>
          </div>

          <div className="mt-4">
            <MockupFrame
              projectId={projectId}
              screen={active}
              viewport={viewport}
              state={state}
              role={role}
              onNavigate={navegarA}
            />
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
