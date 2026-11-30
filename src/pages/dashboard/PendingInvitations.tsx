import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert } from '../../components/Alert';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { Skeleton } from '../../components/Skeleton';
import { useToast } from '../../components/Toast';
import { Icon } from '../../components/icons';
import { useAuth } from '../../hooks/useAuth';
import { acceptInvitation, getMyInvitations, rejectInvitation } from '../../services/invitationsService';
import type { InvitationView } from '../../types/invitations';

/**
 * Invitaciones pendientes del usuario, en su portal.
 *
 * Es la experiencia PRINCIPAL del flujo, no un complemento del correo: el
 * repo no tiene proveedor de correo, y el diseño no depende de uno. Quien
 * recibe una invitacion la encuentra aca.
 *
 * Hasta que acepta, el proyecto no aparece en "Mis proyectos" y no tiene
 * ningun acceso: eso lo garantiza el backend, que crea la membresia recien
 * al aceptar.
 */

export const invitationsQueryKey = ['invitations', 'mine'] as const;

const ROLE_LABELS: Record<string, string> = {
  owner: 'Propietario',
  editor: 'Editor',
  viewer: 'Lector',
};

function formatearFecha(iso: string) {
  return new Date(iso).toLocaleDateString('es-AR', { day: 'numeric', month: 'long' });
}

interface Props {
  /** Solo muestra el contador, para el AppShell. */
  countOnly?: boolean;
}

export function PendingInvitations({ countOnly = false }: Props) {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [aRechazar, setARechazar] = useState<InvitationView | null>(null);

  const query = useQuery({
    queryKey: invitationsQueryKey,
    queryFn: () => getMyInvitations(token as string),
    enabled: Boolean(token),
  });

  const invitaciones = query.data ?? [];

  /**
   * Al aceptar hay que invalidar TAMBIEN la lista de proyectos: el proyecto
   * recien aceptado no estaba ahi, y sin invalidarla el usuario aceptaria y
   * no veria aparecer nada.
   */
  function invalidar() {
    queryClient.invalidateQueries({ queryKey: invitationsQueryKey });
    queryClient.invalidateQueries({ queryKey: ['projects'] });
  }

  const aceptar = useMutation({
    mutationFn: (invitation: InvitationView) => acceptInvitation(invitation.id, token as string),
    onSuccess: (invitation) => {
      invalidar();
      showToast(`Ya tenés acceso a "${invitation.project.name}"`);
    },
    onError: (error: Error) => showToast(error.message, 'danger'),
  });

  const rechazar = useMutation({
    mutationFn: (invitation: InvitationView) => rejectInvitation(invitation.id, token as string),
    onSuccess: (invitation) => {
      invalidar();
      setARechazar(null);
      showToast(`Rechazaste la invitación a "${invitation.project.name}"`);
    },
    onError: (error: Error) => {
      setARechazar(null);
      showToast(error.message, 'danger');
    },
  });

  if (countOnly) {
    if (invitaciones.length === 0) return null;
    return (
      <Badge tone="info">
        {invitaciones.length === 1 ? '1 invitación' : `${invitaciones.length} invitaciones`}
      </Badge>
    );
  }

  if (query.isPending) {
    return <Skeleton variant="block" className="h-24 w-full" />;
  }

  if (query.isError) {
    return (
      <Alert tone="danger" onRetry={() => query.refetch()}>
        No se pudieron cargar tus invitaciones: {(query.error as Error).message}
      </Alert>
    );
  }

  // Sin invitaciones no se ocupa espacio en el portal.
  if (invitaciones.length === 0) return null;

  return (
    <section className="space-y-3" data-testid="pending-invitations">
      <div className="flex items-center gap-2">
        <Icon name="mail" className="text-[18px] text-primary" />
        <h2 className="text-title-sm font-semibold text-on-surface">
          {invitaciones.length === 1 ? 'Te invitaron a un proyecto' : `Te invitaron a ${invitaciones.length} proyectos`}
        </h2>
      </div>

      <div className="space-y-2">
        {invitaciones.map((invitation) => (
          <Card key={invitation.id}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-body-sm font-semibold text-on-surface">
                  {invitation.project.name}
                </p>
                <p className="mt-0.5 text-label-sm text-on-surface-variant">
                  {invitation.invitedBy
                    ? `${invitation.invitedBy.fullName} te invitó como ${ROLE_LABELS[invitation.role] ?? invitation.role}`
                    : `Te invitaron como ${ROLE_LABELS[invitation.role] ?? invitation.role}`}
                </p>
                <p className="mt-0.5 text-label-sm text-outline">
                  Vence el {formatearFecha(invitation.expiresAt)}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setARechazar(invitation)}
                  disabled={aceptar.isPending || rechazar.isPending}
                >
                  Rechazar
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => aceptar.mutate(invitation)}
                  loading={aceptar.isPending && aceptar.variables?.id === invitation.id}
                  disabled={rechazar.isPending}
                >
                  Aceptar
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Rechazar es la accion destructiva del par: no se puede deshacer sin
          pedirle al owner que invite de nuevo. */}
      <ConfirmDialog
        open={aRechazar !== null}
        title="¿Rechazar la invitación?"
        description={
          aRechazar
            ? `No vas a tener acceso a "${aRechazar.project.name}". Para entrar más adelante, el propietario tendría que invitarte de nuevo.`
            : ''
        }
        confirmLabel="Rechazar"
        tone="danger"
        isConfirming={rechazar.isPending}
        onConfirm={() => aRechazar && rechazar.mutate(aRechazar)}
        onCancel={() => setARechazar(null)}
      />
    </section>
  );
}
