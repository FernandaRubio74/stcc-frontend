import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import { AppShell } from '../../components/AppShell';
import { Alert } from '../../components/Alert';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { EmptyState } from '../../components/EmptyState';
import { Skeleton } from '../../components/Skeleton';
import { useToast } from '../../components/Toast';
import { useAuth } from '../../hooks/useAuth';
import { usePageTitle } from '../../hooks/usePageTitle';
import { acceptInvitation, getMyInvitations, rejectInvitation } from '../../services/invitationsService';
import { invitationsQueryKey } from './PendingInvitations';

/**
 * Pantalla de una invitacion puntual, para abrir desde el enlace del correo.
 *
 * No existe un endpoint que devuelva UNA invitacion por id sin sesion, y es
 * deliberado: el backend resuelve el destinatario por el email del token de
 * sesion, nunca por el token del enlace, asi que quien abra el enlace tiene
 * que estar logueado con la cuenta invitada. El enlace es una comodidad, no
 * un mecanismo de autorizacion - si lo fuera, reenviarlo le daria acceso a
 * cualquiera.
 *
 * Por eso esta pantalla busca la invitacion entre las pendientes del usuario
 * autenticado. Si no esta ahi, o no es para esta cuenta, se explica en vez
 * de mostrar un error tecnico.
 */

const ROLE_LABELS: Record<string, string> = {
  owner: 'Propietario',
  editor: 'Editor',
  viewer: 'Lector',
};

export function InvitationPage() {
  const { invitationId } = useParams();
  const { token, user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  usePageTitle('Invitación');

  const query = useQuery({
    queryKey: invitationsQueryKey,
    queryFn: () => getMyInvitations(token as string),
    enabled: Boolean(token),
  });

  const invitation = (query.data ?? []).find((candidate) => candidate.id === invitationId) ?? null;

  function invalidar() {
    queryClient.invalidateQueries({ queryKey: invitationsQueryKey });
    queryClient.invalidateQueries({ queryKey: ['projects'] });
  }

  const aceptar = useMutation({
    mutationFn: () => acceptInvitation(invitationId as string, token as string),
    onSuccess: (aceptada) => {
      invalidar();
      showToast(`Ya tenés acceso a "${aceptada.project.name}"`);
      navigate(`/projects/${aceptada.project.id}`, { replace: true });
    },
    onError: (error: Error) => showToast(error.message, 'danger'),
  });

  const rechazar = useMutation({
    mutationFn: () => rejectInvitation(invitationId as string, token as string),
    onSuccess: () => {
      invalidar();
      showToast('Rechazaste la invitación');
      navigate('/dashboard', { replace: true });
    },
    onError: (error: Error) => showToast(error.message, 'danger'),
  });

  return (
    <AppShell>
      <div className="mx-auto flex max-w-xl flex-col gap-space-lg">
        {query.isPending && <Skeleton variant="block" className="h-40 w-full" />}

        {query.isError && (
          <Alert tone="danger" onRetry={() => query.refetch()}>
            No se pudo cargar la invitación: {(query.error as Error).message}
          </Alert>
        )}

        {!query.isPending && !query.isError && !invitation && (
          <EmptyState
            title="Esta invitación no está disponible"
            description={`Puede que ya la hayas respondido, que haya vencido, que el propietario la haya cancelado, o que sea para otra cuenta. Estás usando ${user?.email ?? 'esta cuenta'}.`}
            action={
              <Button variant="secondary" onClick={() => navigate('/dashboard')}>
                Ir a mis proyectos
              </Button>
            }
          />
        )}

        {invitation && (
          <Card data-testid="invitation-detail">
            <h1 className="text-title-md font-semibold text-on-surface">{invitation.project.name}</h1>
            <p className="mt-1 text-body-sm text-on-surface-variant">
              {invitation.invitedBy
                ? `${invitation.invitedBy.fullName} te invitó a colaborar como ${ROLE_LABELS[invitation.role] ?? invitation.role}.`
                : `Te invitaron a colaborar como ${ROLE_LABELS[invitation.role] ?? invitation.role}.`}
            </p>
            <p className="mt-3 text-label-sm text-outline">
              Hasta que aceptes, este proyecto no aparece en tu lista ni tenés ningún acceso.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-2">
              <Button
                variant="primary"
                onClick={() => aceptar.mutate()}
                loading={aceptar.isPending}
                disabled={rechazar.isPending}
              >
                Aceptar invitación
              </Button>
              <Button
                variant="secondary"
                onClick={() => rechazar.mutate()}
                loading={rechazar.isPending}
                disabled={aceptar.isPending}
              >
                Rechazar
              </Button>
            </div>
          </Card>
        )}
      </div>
    </AppShell>
  );
}
