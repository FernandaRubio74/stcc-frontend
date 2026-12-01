import type { ProjectRole } from './screens';

export type InvitationStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'CANCELED' | 'EXPIRED';

export interface InvitationView {
  id: string;
  /** Email del invitado, siempre en minusculas (lo normaliza el backend). */
  email: string;
  role: ProjectRole;
  /**
   * EXPIRED lo deriva el backend de la fecha de vencimiento al leer, asi que
   * puede llegar en EXPIRED aunque en la base todavia diga PENDING.
   */
  status: InvitationStatus;
  createdAt: string;
  respondedAt: string | null;
  expiresAt: string;
  project: { id: string; name: string };
  invitedBy: { id: string; email: string; fullName: string } | null;
}
