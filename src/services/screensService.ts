import { apiFetch, apiFetchBlob, apiFetchText } from '../lib/apiClient';
import type {
  MockupCatalog,
  MockupState,
  MockupViewport,
  NavigationEdge,
  Screen,
  ScreenMapState,
  ScreenMapVersionView,
} from '../types/screens';

export function getScreenMap(projectId: string, token: string): Promise<ScreenMapState> {
  return apiFetch<ScreenMapState>(`/projects/${projectId}/screens`, { token });
}

export function generateScreenMap(projectId: string, token: string): Promise<ScreenMapVersionView> {
  return apiFetch<ScreenMapVersionView>(`/projects/${projectId}/screens/generate`, {
    method: 'POST',
    token,
  });
}

export function refineScreens(projectId: string, instruction: string, token: string): Promise<ScreenMapVersionView> {
  return apiFetch<ScreenMapVersionView>(`/projects/${projectId}/screens/refine`, {
    method: 'POST',
    body: JSON.stringify({ instruction }),
    token,
  });
}

export function updateScreens(
  projectId: string,
  screens: Screen[],
  navigation: NavigationEdge[],
  token: string,
): Promise<ScreenMapVersionView> {
  return apiFetch<ScreenMapVersionView>(`/projects/${projectId}/screens`, {
    method: 'PATCH',
    body: JSON.stringify({ screens, navigation }),
    token,
  });
}

export function approveScreenMapVersion(projectId: string, token: string): Promise<ScreenMapVersionView> {
  return apiFetch<ScreenMapVersionView>(`/projects/${projectId}/screens/approve`, {
    method: 'POST',
    token,
  });
}

// --- Maquetas ---

export function getMockupCatalog(projectId: string, token: string): Promise<MockupCatalog> {
  return apiFetch<MockupCatalog>(`/projects/${projectId}/screens/mockups`, { token });
}

export interface MockupOptions {
  viewport: MockupViewport;
  state?: MockupState;
  /** Rol de dominio activo: filtra las acciones reservadas a otros roles. */
  role?: string | null;
  annotations?: boolean;
}

/**
 * HTML de una maqueta. Se trae como texto (no se apunta el iframe al
 * endpoint) porque un iframe no puede mandar la cabecera Authorization:
 * ver apiFetchText.
 */
export function getScreenMockup(
  projectId: string,
  screenRef: string | number,
  { viewport, state = 'normal', role = null, annotations = false }: MockupOptions,
  token: string,
): Promise<string> {
  const params = new URLSearchParams({ viewport, state });
  if (role) params.set('role', role);
  if (annotations) params.set('annotations', 'true');

  return apiFetchText(`/projects/${projectId}/screens/${screenRef}/mockup?${params.toString()}`, { token });
}

export function downloadMockupBundle(projectId: string, token: string): Promise<Blob> {
  return apiFetchBlob(`/projects/${projectId}/screens/mockups/download`, { token });
}
