/** Forma estándar de las respuestas paginadas de la API. */
export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

/** Cuántos documentos saltear según la página (page empieza en 1). */
export const getSkip = (page: number, limit: number) => (page - 1) * limit;

export function buildPage<T>(items: T[], total: number, page: number, limit: number): Page<T> {
  return { items, total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) };
}
