import axios, { AxiosError } from 'axios';
import { API_URL } from '../config/env';
import { clearSession, getToken } from '../utils/storage';
import { feedback } from '../utils/feedback';

// Permite marcar una request como "silenciosa" (no muestra notificación de error automática)
declare module 'axios' {
  interface AxiosRequestConfig {
    silent?: boolean;
  }
}

/** Error normalizado que reciben las páginas cuando falla una llamada a la API. */
export class ApiError extends Error {
  readonly isApiError = true;
  constructor(
    message: string,
    public status: number,
    public code: string,
    public details?: unknown,
  ) {
    super(message);
  }
}

interface ApiErrorBody {
  error?: { message?: string; code?: string; details?: unknown };
}

/** Instancia única de axios para hablar con el backend. */
export const api = axios.create({ baseURL: API_URL, timeout: 20000 });

// 1) Antes de cada request: adjunta el token JWT (si hay sesión)
api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

/** Si la respuesta de error vino como Blob (descargas), la convertimos a JSON. */
async function readErrorBody(data: unknown): Promise<ApiErrorBody | undefined> {
  if (data instanceof Blob) {
    try {
      return JSON.parse(await data.text()) as ApiErrorBody;
    } catch {
      return undefined;
    }
  }
  return data as ApiErrorBody | undefined;
}

// 2) Después de cada respuesta con error: muestra el mensaje y maneja la sesión vencida
api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    // Sin respuesta: el backend está caído, dormido (Render) o hay un problema de red/CORS
    if (!error.response) {
      const message =
        error.code === 'ECONNABORTED'
          ? 'El servidor tardó demasiado en responder. Si usás Render, esperá unos segundos y reintentá.'
          : 'No se pudo conectar con el servidor. Verificá que el backend esté levantado.';
      if (!error.config?.silent) feedback.error(message, 'Sin conexión');
      return Promise.reject(new ApiError(message, 0, 'NETWORK_ERROR'));
    }

    const { status } = error.response;
    const body = await readErrorBody(error.response.data);
    const message = body?.error?.message ?? 'Ocurrió un error inesperado';
    const code = body?.error?.code ?? 'UNKNOWN_ERROR';

    // 401 con sesión iniciada = token vencido o inválido -> cerramos sesión y vamos al login
    const hadToken = Boolean(error.config?.headers?.Authorization);
    if (status === 401 && hadToken) {
      clearSession();
      if (!window.location.pathname.startsWith('/login')) {
        window.location.assign('/login?expired=1');
      }
      return Promise.reject(new ApiError('Tu sesión expiró', status, code));
    }

    if (!error.config?.silent) feedback.error(message);
    return Promise.reject(new ApiError(message, status, code, body?.error?.details));
  },
);

/** Saca el mensaje de cualquier error (para mostrarlo en un Alert dentro de la página). */
export const getErrorMessage = (error: unknown) =>
  error instanceof Error ? error.message : 'Ocurrió un error inesperado';
