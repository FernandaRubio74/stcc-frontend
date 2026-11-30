import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MockupGallery } from '../../src/pages/project/screens/MockupGallery';
import { AuthProvider } from '../../src/store/AuthContext';
import * as screensService from '../../src/services/screensService';
import type { MockupCatalog } from '../../src/types/screens';

vi.mock('../../src/services/screensService');

const CATALOGO: MockupCatalog = {
  versionNumber: 2,
  screens: [
    {
      index: 0,
      slug: 'envios-del-dia',
      name: 'Envios del dia',
      purpose: 'Seguimiento de los envios asignados',
      visibleToRoles: ['owner', 'editor'],
      roles: ['Repartidor', 'Administrador'],
      hasLayout: true,
      navigatesTo: ['Alta de envio'],
    },
    {
      index: 1,
      slug: 'alta-de-envio',
      name: 'Alta de envio',
      purpose: 'Crear un envio nuevo',
      visibleToRoles: ['owner'],
      roles: ['Administrador'],
      hasLayout: false,
      navigatesTo: [],
    },
  ],
};

function renderGallery(props: Partial<Parameters<typeof MockupGallery>[0]> = {}) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: 0 } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <MockupGallery projectId="p1" {...props} />
      </AuthProvider>
    </QueryClientProvider>,
  );
}

const HTML_MAQUETA = '<!doctype html><html><body><h1>Envios del dia</h1></body></html>';

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.setItem(
    'ideator.auth',
    JSON.stringify({ token: 'jwt', user: { id: '1', email: 'a@b.com', fullName: 'Ana' } }),
  );
  vi.mocked(screensService.getMockupCatalog).mockResolvedValue(CATALOGO);
  vi.mocked(screensService.getScreenMockup).mockResolvedValue(HTML_MAQUETA);
});

describe('MockupGallery', () => {
  it('muestra la primera pantalla del catalogo en un iframe aislado', async () => {
    renderGallery();

    const frame = await screen.findByTestId('mockup-frame-envios-del-dia');

    // El aislamiento es la propiedad que importa: sandbox vacio revoca
    // scripts, formularios, popups y acceso al documento padre, y srcDoc
    // deja el documento en un origen opaco.
    expect(frame).toHaveAttribute('sandbox', '');
    expect(frame).toHaveAttribute('srcdoc', HTML_MAQUETA);
  });

  it('pide la maqueta en escritorio por defecto y cambia a movil al elegirlo', async () => {
    const user = userEvent.setup();
    renderGallery();

    await screen.findByTestId('mockup-frame-envios-del-dia');
    expect(screensService.getScreenMockup).toHaveBeenCalledWith(
      'p1',
      'envios-del-dia',
      expect.objectContaining({ viewport: 'desktop' }),
      'jwt',
    );

    await user.click(screen.getByRole('button', { name: /Móvil/ }));

    await waitFor(() => {
      expect(screensService.getScreenMockup).toHaveBeenCalledWith(
        'p1',
        'envios-del-dia',
        expect.objectContaining({ viewport: 'mobile' }),
        'jwt',
      );
    });
  });

  it('cambia de estado para ver el vacio, la carga y el error', async () => {
    const user = userEvent.setup();
    renderGallery();
    await screen.findByTestId('mockup-frame-envios-del-dia');

    await user.selectOptions(screen.getByLabelText('Estado'), 'empty');

    await waitFor(() => {
      expect(screensService.getScreenMockup).toHaveBeenCalledWith(
        'p1',
        'envios-del-dia',
        expect.objectContaining({ state: 'empty' }),
        'jwt',
      );
    });
  });

  it('filtra por rol de dominio, que es distinto del rol de permisos', async () => {
    const user = userEvent.setup();
    renderGallery();
    await screen.findByTestId('mockup-frame-envios-del-dia');

    // Los roles salen de todas las pantallas, sin repetir.
    await user.selectOptions(screen.getByLabelText('Rol'), 'Repartidor');

    await waitFor(() => {
      expect(screensService.getScreenMockup).toHaveBeenCalledWith(
        'p1',
        'envios-del-dia',
        expect.objectContaining({ role: 'Repartidor' }),
        'jwt',
      );
    });
  });

  it('navega a otra pantalla desde el destino de una accion (prototipo clicable)', async () => {
    const user = userEvent.setup();
    renderGallery();
    await screen.findByTestId('mockup-frame-envios-del-dia');

    await user.click(screen.getByRole('button', { name: 'Alta de envio' }));

    expect(await screen.findByTestId('mockup-frame-alta-de-envio')).toBeInTheDocument();
  });

  it('permite elegir cualquier pantalla desde la galeria', async () => {
    const user = userEvent.setup();
    renderGallery();
    await screen.findByTestId('mockup-frame-envios-del-dia');

    await user.click(screen.getByRole('button', { name: /Alta de envio\s*simple/ }));

    expect(await screen.findByTestId('mockup-frame-alta-de-envio')).toBeInTheDocument();
  });

  /**
   * Honestidad con el usuario: una pantalla sin maquetado se ve simple
   * porque la IA no lo produjo, no porque la maqueta este mal. Sin este
   * aviso, el usuario concluye que la funcionalidad no sirve.
   */
  it('avisa cuantas pantallas se ven simplificadas y ofrece regenerar', async () => {
    const onRegenerate = vi.fn();
    const user = userEvent.setup();
    renderGallery({ onRegenerate });

    expect(await screen.findByText(/Una pantalla no tiene maquetado detallado/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Regenerar con alta fidelidad' }));

    expect(onRegenerate).toHaveBeenCalledTimes(1);
  });

  it('no ofrece regenerar si todas las pantallas ya tienen maquetado', async () => {
    vi.mocked(screensService.getMockupCatalog).mockResolvedValue({
      versionNumber: 3,
      screens: [{ ...CATALOGO.screens[0] }],
    });

    renderGallery({ onRegenerate: vi.fn() });

    await screen.findByTestId('mockup-frame-envios-del-dia');
    expect(screen.queryByRole('button', { name: 'Regenerar con alta fidelidad' })).not.toBeInTheDocument();
    expect(screen.queryByText(/maquetado detallado/)).not.toBeInTheDocument();
  });

  it('muestra el error de la maqueta sin tirar abajo la galeria, con opcion de reintentar', async () => {
    const { ApiError } = await import('../../src/lib/apiClient');
    vi.mocked(screensService.getScreenMockup).mockRejectedValue(new ApiError('Pantalla inexistente', 404));

    renderGallery();

    expect(await screen.findByText(/No se pudo cargar la maqueta/)).toBeInTheDocument();
    // La galeria sigue en pie: se puede elegir otra pantalla.
    expect(screen.getByRole('button', { name: /Envios del dia/ })).toBeInTheDocument();
  });

  it('no renderiza nada si el proyecto todavia no tiene pantallas', async () => {
    vi.mocked(screensService.getMockupCatalog).mockResolvedValue({ versionNumber: 1, screens: [] });

    const { container } = renderGallery();

    await waitFor(() => {
      expect(screen.queryByTestId('mockup-gallery')).not.toBeInTheDocument();
    });
    expect(container.querySelector('iframe')).toBeNull();
  });
});
