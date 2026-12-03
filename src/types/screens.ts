export type ProjectRole = 'owner' | 'editor' | 'viewer';

export type ScreenElementType = 'list' | 'form' | 'field' | 'button' | 'text' | 'image' | 'nav';

export interface ScreenElement {
  type: ScreenElementType;
  label: string;
  // "Entidad.atributo" real del modelo de datos aprobado, o null.
  dataField: string | null;
  // "METODO /ruta" real de la API aprobada, o null.
  endpointRef: string | null;
}

export interface Screen {
  name: string;
  purpose: string;
  mainElements: ScreenElement[];
  visibleToRoles: ProjectRole[];
}

export interface NavigationEdge {
  from: string;
  to: string;
  label: string;
}

/**
 * Problemas del mapa. El borrador se guarda igual (antes la generacion se
 * descartaba entera); lo que queda bloqueado es aprobar.
 */
export interface ScreenMapIssues {
  /** Roles de permisos sin ninguna pantalla visible. */
  uncoveredRoles: ProjectRole[];
  /** Referencias a campos o endpoints que no existen. */
  invalidReferences: string[];
  /** Aristas de navegacion hacia pantallas inexistentes. */
  invalidEdges: string[];
}

export type ScreenMapVersionStatus = 'DRAFT' | 'APPROVED';

export interface ScreenMapVersionView {
  id: string;
  versionNumber: number;
  status: ScreenMapVersionStatus;
  screens: Screen[];
  navigation: NavigationEdge[];
  diagram: string;
  createdAt: string;
  createdById: string | null;
  approvedAt: string | null;
  approvedById: string | null;
  /** Aditivo: null cuando el mapa esta coherente. */
  mapIssues?: ScreenMapIssues | null;
}

export interface ScreenMapState {
  draft: ScreenMapVersionView | null;
  approved: ScreenMapVersionView | null;
}

// --- Maquetas de alta fidelidad (mockup/renderer.js en el backend) ---

export type MockupViewport = 'desktop' | 'mobile';

export type MockupState = 'normal' | 'loading' | 'empty' | 'error' | 'success';

export interface MockupScreenSummary {
  index: number;
  /** Identificador estable derivado del nombre; se usa en la URL. */
  slug: string;
  name: string;
  purpose: string;
  visibleToRoles: ProjectRole[];
  /** Roles de dominio del producto, distintos de los de permisos. */
  roles: string[];
  /**
   * false = la IA no produjo maquetado y la pantalla se deriva de
   * `mainElements`, asi que se ve simple. Es lo que habilita el boton
   * "Regenerar con alta fidelidad".
   */
  hasLayout: boolean;
  /** Pantallas a las que llevan sus acciones, para el prototipo clicable. */
  navigatesTo: string[];
}

export interface MockupCatalog {
  versionNumber: number;
  screens: MockupScreenSummary[];
}
