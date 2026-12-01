import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert } from '../../components/Alert';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { Skeleton } from '../../components/Skeleton';
import { useToast } from '../../components/Toast';
import { useAuth } from '../../hooks/useAuth';
import { cancelInvitation, getProjectInvitations, resendInvitation } from '../../services/invitationsService';
import type { InvitationStatus, InvitationView } from '../../types/invitations';
import type { ProjectRole } from '../../types/screens';

/**
 * Invitaciones del proyecto, para que el owner vea en que estado quedo cada
 * una y pueda cancelarlas o reenviarlas.
 *
 * Existe porque sin esto una invitacion enviada es invisible: el owner no
 * sabe si la persona la vio, la rechazo o si vencio, y lo unico que ve es
 * que no aparece en la lista de miembros.
 */

const ROLE_LABELS: Record<ProjectRole, string> = {
  owner: 'Propietario',
  editor: 'Editor',
  viewer: 'Lector',
};

const STATUS_LABELS: Record<InvitationStatus, string> = {
  PENDING: 'Pendiente',
  ACCEPTED: 'Aceptada',
  REJECTED: 'Rechazada',
  CANCELED: 'Cancelada',
  EXPIRED: 'Vencida',
};

const STATUS_TONES: Record<InvitationStatus, 'neutral' | 'success' | 'warning' | 'danger' | 'info'> = {
  PENDING: 'info',
  ACCEPTED: 'success',
  REJECTED: 'neutral',
  CANCELED: 'neutral',
  EXPIRED: 'warning',
};

function formatearFecha(iso: string) {
  return new Date(iso).toLocaleDateString('es-AR', { day: 'numeric', month: 'short' });
}

export function projectInvitationsQueryKey(projectId: string) {
  return ['project', projectId, 'invitations'] as const;
}

interface Props {
  projectId: string;
  /** Solo el owner puede cancelar y reenviar. */
  canManage: boolean;
}

export function ProjectInvitations({ projectId, canManage }: Props) {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [aCancelar, setACancelar] = useState<InvitationView | null>(null);

  const query = useQuery({
    queryKey: projectInvitationsQueryKey(projectId),
    queryFn: () => getProjectInvitations(projectId, token as string),
    enabled: Boolean(token),
  });

  function invalidar() {
    queryClient.invalidateQueries({ queryKey: projectInvitationsQueryKey(projectId) });
  }

  const cancelar = useMutation({
    mutationFn: (invitation: InvitationView) => cancelInvitation(projectId, invitation.id, token as string),
    onSuccess: () => {
      invalidar();
      setACancelar(null);
      showToast('Invitación cancelada');
    },
    onError: (error: Error) => {
      setACancelar(null);
      showToast(error.message, 'danger');
    },
  });

  const reenviar = useMutation({
    mutationFn: (invitation: InvitationView) => resendInvitation(projectId, invitation.id, token as string),
    onSuccess: () => {
      invalidar();
      // Se aclara el efecto real: el enlace anterior deja de servir.
      showToast('Invitación reenviada con un enlace nuevo');
    },
    onError: (error: Error) => showToast(error.message, 'danger'),
  });

  if (query.isPending) {
    return <Skeleton variant="block" className="h-20 w-full" />;
  }

  if (query.isError) {
    return (
      <Alert tone="danger" onRetry={() => query.refetch()}>
        No se pudieron cargar las invitaciones: {(query.error as Error).message}
      </Alert>
    );
  }

  const invitaciones = query.data ?? [];
  if (invitaciones.length === 0) return null;

  return (
    <Card data-testid="project-invitations">
      <h3 className="text-body-sm font-semibold text-on-surface">Invitaciones</h3>
      <p className="mt-0.5 text-label-sm text-on-surface-variant">
        Una persona invitada no tiene acceso al proyecto hasta que acepta.
      </p>

      <ul className="mt-4 flex flex-col gap-2">
        {invitaciones.map((invitation) => {
          const pendiente = invitation.status === 'PENDING';

          return (
            <li
              key={invitation.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-outline-variant/40 px-3 py-2"
            >
              <div className="min-w-0">
                <p className="truncate text-label-md text-on-surface">{invitation.email}</p>
                <p className="text-label-sm text-outline">
                  {ROLE_LABELS[invitation.role] ?? invitation.role} · invitada el{' '}
                  {formatearFecha(invitation.createdAt)}
                  {pendiente ? ` · vence el ${formatearFecha(invitation.expiresAt)}` : ''}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <Badge tone={STATUS_TONES[invitation.status]}>{STATUS_LABELS[invitation.status]}</Badge>

                {canManage && pendiente && (
                  <>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => reenviar.mutate(invitation)}
                      loading={reenviar.isPending && reenviar.variables?.id === invitation.id}
                    >
                      Reenviar
                    </Button>
                    <Button variant="secondary" size="sm" onClick={() => setACancelar(invitation)}>
                      Cancelar
                    </Button>
                  </>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      <ConfirmDialog
        open={aCancelar !== null}
        title="¿Cancelar la invitación?"
        description={
          aCancelar
            ? `${aCancelar.email} no va a poder aceptarla, y el enlace que recibió deja de funcionar. Podés invitar a esa persona de nuevo más adelante.`
            : ''
        }
        confirmLabel="Cancelar invitación"
        tone="danger"
        isConfirming={cancelar.isPending}
        onConfirm={() => aCancelar && cancelar.mutate(aCancelar)}
        onCancel={() => setACancelar(null)}
      />
    </Card>
  );
}
