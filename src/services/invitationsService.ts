import { apiFetch } from '../lib/apiClient';
import type { ProjectRole } from '../types/screens';
import type { InvitationView } from '../types/invitations';

// --- Del invitado ---

/**
 * Mis invitaciones pendientes. No lleva projectId: el backend las resuelve
 * por el email de la sesion, porque quien recibe una invitacion todavia NO
 * es miembro de ese proyecto.
 */
export function getMyInvitations(token: string): Promise<InvitationView[]> {
  return apiFetch<InvitationView[]>('/invitations', { token });
}

export function acceptInvitation(invitationId: string, token: string): Promise<InvitationView> {
  return apiFetch<InvitationView>(`/invitations/${invitationId}/accept`, { method: 'POST', token });
}

export function rejectInvitation(invitationId: string, token: string): Promise<InvitationView> {
  return apiFetch<InvitationView>(`/invitations/${invitationId}/reject`, { method: 'POST', token });
}

// --- Del owner del proyecto ---

export function getProjectInvitations(projectId: string, token: string): Promise<InvitationView[]> {
  return apiFetch<InvitationView[]>(`/projects/${projectId}/invitations`, { token });
}

export function sendInvitation(
  projectId: string,
  email: string,
  role: ProjectRole,
  token: string,
): Promise<InvitationView> {
  return apiFetch<InvitationView>(`/projects/${projectId}/invitations`, {
    method: 'POST',
    body: JSON.stringify({ email, role }),
    token,
  });
}

export function cancelInvitation(
  projectId: string,
  invitationId: string,
  token: string,
): Promise<InvitationView> {
  return apiFetch<InvitationView>(`/projects/${projectId}/invitations/${invitationId}`, {
    method: 'DELETE',
    token,
  });
}

export function resendInvitation(
  projectId: string,
  invitationId: string,
  token: string,
): Promise<InvitationView> {
  return apiFetch<InvitationView>(`/projects/${projectId}/invitations/${invitationId}/resend`, {
    method: 'POST',
    token,
  });
}
