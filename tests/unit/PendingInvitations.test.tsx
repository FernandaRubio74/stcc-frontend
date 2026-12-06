import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { PendingInvitations } from '../../src/pages/dashboard/PendingInvitations';
import { AuthProvider } from '../../src/store/AuthContext';
import { ToastProvider } from '../../src/components/Toast';
import * as invitationsService from '../../src/services/invitationsService';
import type { InvitationView } from '../../src/types/invitations';

vi.mock('../../src/services/invitationsService');

const INVITACION: InvitationView = {
  id: 'inv-1',
  email: 'ana@ideator.com',
  role: 'editor',
  status: 'PENDING',
  createdAt: '2026-11-20T10:00:00.000Z',
  respondedAt: null,
  expiresAt: '2026-12-07T10:00:00.000Z',
  project: { id: 'p1', name: 'Courier Urbano' },
  invitedBy: { id: 'u2', email: 'dueno@ideator.com', fullName: 'Diego Dueño' },
};

function renderPanel() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: 0 } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <ToastProvider>
          <PendingInvitations />
        </ToastProvider>
      </AuthProvider>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.setItem(
    'ideator.auth',
    JSON.stringify({ token: 'jwt', user: { id: 'u1', email: 'ana@ideator.com', fullName: 'Ana' } }),
  );
  vi.mocked(invitationsService.getMyInvitations).mockResolvedValue([INVITACION]);
  vi.mocked(invitationsService.acceptInvitation).mockResolvedValue({ ...INVITACION, status: 'ACCEPTED' });
  vi.mocked(invitationsService.rejectInvitation).mockResolvedValue({ ...INVITACION, status: 'REJECTED' });
});

describe('PendingInvitations', () => {
  it('muestra el proyecto, quien invita y el rol ofrecido', async () => {
    renderPanel();

    expect(await screen.findByText('Courier Urbano')).toBeInTheDocument();
    expect(screen.getByText(/Diego Dueño te invitó como Editor/)).toBeInTheDocument();
  });

  it('aceptar llama al servicio y avisa del acceso obtenido', async () => {
    const user = userEvent.setup();
    renderPanel();

    await user.click(await screen.findByRole('button', { name: 'Aceptar' }));

    await waitFor(() => {
      expect(invitationsService.acceptInvitation).toHaveBeenCalledWith('inv-1', 'jwt');
    });
    expect(await screen.findByText(/Ya tenés acceso a "Courier Urbano"/)).toBeInTheDocument();
  });

  /**
   * Rechazar es la accion destructiva del par: no se deshace sin pedirle al
   * owner que invite de nuevo, asi que pide confirmacion.
   */
  it('rechazar pide confirmacion antes de llamar al servicio', async () => {
    const user = userEvent.setup();
    renderPanel();

    await user.click(await screen.findByRole('button', { name: 'Rechazar' }));

    expect(invitationsService.rejectInvitation).not.toHaveBeenCalled();
    expect(await screen.findByText('¿Rechazar la invitación?')).toBeInTheDocument();

    // Hay dos botones "Rechazar": el de la tarjeta y el de confirmacion del
    // dialogo. Se busca dentro del dialogo para no depender del orden.
    const dialogo = screen.getByRole('dialog');
    await user.click(within(dialogo).getByRole('button', { name: 'Rechazar' }));

    await waitFor(() => {
      expect(invitationsService.rejectInvitation).toHaveBeenCalledWith('inv-1', 'jwt');
    });
  });

  it('no ocupa espacio en el portal si no hay invitaciones', async () => {
    vi.mocked(invitationsService.getMyInvitations).mockResolvedValue([]);

    renderPanel();

    await waitFor(() => {
      expect(screen.queryByTestId('pending-invitations')).not.toBeInTheDocument();
    });
  });

  it('muestra un error accionable si no se pueden cargar', async () => {
    const { ApiError } = await import('../../src/lib/apiClient');
    vi.mocked(invitationsService.getMyInvitations).mockRejectedValue(new ApiError('Sin conexión', 0));

    renderPanel();

    expect(await screen.findByText(/No se pudieron cargar tus invitaciones/)).toBeInTheDocument();
  });

  it('en modo contador solo muestra el badge con la cantidad', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    vi.mocked(invitationsService.getMyInvitations).mockResolvedValue([INVITACION, { ...INVITACION, id: 'inv-2' }]);

    render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <ToastProvider>
            <PendingInvitations countOnly />
          </ToastProvider>
        </AuthProvider>
      </QueryClientProvider>,
    );

    expect(await screen.findByText('2 invitaciones')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Aceptar' })).not.toBeInTheDocument();
  });
});
