/**
 * Variables de entorno del frontend (Vite las inyecta al compilar).
 * Si falta VITE_API_URL usamos la del backend local y avisamos en la consola.
 */
const DEFAULT_API_URL = 'http://localhost:4000/api';

if (!import.meta.env.VITE_API_URL) {
  console.warn(
    `[config] Falta VITE_API_URL en frontend/.env. Se usa ${DEFAULT_API_URL}. ` +
      'Copiá frontend/.env.example a frontend/.env.',
  );
}

export const API_URL = (import.meta.env.VITE_API_URL || DEFAULT_API_URL).replace(/\/+$/, '');
export const APP_NAME = import.meta.env.VITE_APP_NAME || 'NetworkingHub';
