const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

/**
 * Un problema de validacion del backend, tal como lo arma
 * `common/middlewares/validate.js`: `field` es la ruta del campo con puntos
 * (ej. "instruction"), no un array.
 *
 * Antes este tipo declaraba `path: (string | number)[]`, una forma que el
 * backend nunca envio. Nadie lo noto porque ningun componente llegaba a
 * leer los detalles.
 */
export interface ApiValidationIssue {
  field: string;
  message: string;
}

export class ApiError extends Error {
  status: number;
  details?: ApiValidationIssue[];
  /** Solo presente en el 409 de cobertura de la etapa de pruebas (ver
   * testing.controller.js): requisitos/endpoints/pantallas sin casos. */
  gaps?: { missingRequirements: string[]; missingEndpoints: string[]; missingScreens: string[] };

  constructor(
    message: string,
    status: number,
    details?: ApiValidationIssue[],
    gaps?: ApiError['gaps'],
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
    this.gaps = gaps;
  }

  /**
   * El mensaje que se le muestra al usuario.
   *
   * Para un 400 de validacion el backend responde siempre `"Datos
   * invalidos"` y manda el motivo real en `details`. Mostrar solo `message`
   * dejaba al usuario con un cartel que no explica nada: era el caso de una
   * instruccion mas larga que el tope del chat, que se leia como una falla
   * de la aplicacion y no como "acortala".
   */
  get userMessage(): string {
    if (!this.details || this.details.length === 0) return this.message;
    return this.details.map((issue) => issue.message).join('. ');
  }
}

export interface ApiFetchOptions extends RequestInit {
  token?: string;
}

export async function apiFetch<T>(path: string, options: ApiFetchOptions = {}): Promise<T> {
  const { token, ...init } = options;
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...init.headers,
      },
    });
  } catch {
    throw new ApiError('No se pudo conectar con el servidor. Intenta nuevamente.', 0);
  }

  const body = await response.json().catch(() => null);

  if (!response.ok) {
    const message = body?.error || 'Ocurrió un error inesperado';
    throw new ApiError(message, response.status, body?.details, body?.gaps);
  }

  return body as T;
}

/**
 * Para respuestas de texto plano, hoy el HTML de las maquetas de pantalla.
 *
 * Por que no se apunta el iframe directo al endpoint con `src`: la sesion es
 * un bearer token en localStorage, y un iframe no puede mandar cabeceras, asi
 * que `src` llegaria sin Authorization y daria 401. Se trae el HTML con el
 * token y se inyecta con `srcDoc`, que ademas deja el documento en un origen
 * opaco (mas aislado que servirlo desde el dominio de la API).
 *
 * Igual que apiFetchBlob: el exito es texto, pero los rechazos del backend
 * vienen en JSON (404 si la pantalla no existe, 409 si no hay mapa).
 */
export async function apiFetchText(path: string, options: ApiFetchOptions = {}): Promise<string> {
  const { token, ...init } = options;
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...init.headers,
      },
    });
  } catch {
    throw new ApiError('No se pudo conectar con el servidor. Intenta nuevamente.', 0);
  }

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new ApiError(body?.error || 'Ocurrió un error inesperado', response.status, body?.details);
  }

  return response.text();
}

/**
 * Para respuestas binarias (US-037: el zip con los dos documentos), donde
 * `apiFetch` no sirve porque siempre intenta parsear JSON. Los rechazos del
 * backend igual vienen en JSON (ej. 409 si falta generar un documento), asi
 * que el error se lee como JSON y el exito como blob.
 */
export async function apiFetchBlob(path: string, options: ApiFetchOptions = {}): Promise<Blob> {
  const { token, ...init } = options;
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...init.headers,
      },
    });
  } catch {
    throw new ApiError('No se pudo conectar con el servidor. Intenta nuevamente.', 0);
  }

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new ApiError(body?.error || 'Ocurrió un error inesperado', response.status, body?.details);
  }

  return response.blob();
}
