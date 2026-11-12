import path from 'path';

/**
 * Rutas absolutas a carpetas del backend.
 * Funciona igual corriendo desde src/ (tsx) o desde dist/ (compilado),
 * porque en ambos casos este archivo está dos niveles debajo de backend/.
 */
export const BACKEND_ROOT = path.resolve(__dirname, '..', '..');
export const LOGS_DIR = path.join(BACKEND_ROOT, 'logs');
export const UPLOADS_DIR = path.join(BACKEND_ROOT, 'uploads');
export const ENV_FILE = path.join(BACKEND_ROOT, '.env');
