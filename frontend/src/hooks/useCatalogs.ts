import { useEffect, useState } from 'react';
import { catalogsApi } from '../api/catalogs';
import type { Catalogs } from '../types';

// Cache en memoria: los catálogos no cambian, así que los pedimos UNA sola vez por sesión.
let cache: Catalogs | null = null;
let pending: Promise<Catalogs> | null = null;

/**
 * Devuelve los catálogos (rubros, intereses, tipos de evento) o null mientras cargan.
 * Uso: const catalogs = useCatalogs();
 */
export function useCatalogs(): Catalogs | null {
  const [catalogs, setCatalogs] = useState<Catalogs | null>(cache);

  useEffect(() => {
    if (cache) return;
    if (!pending) {
      pending = catalogsApi.get().then((data) => {
        cache = data;
        return data;
      });
    }
    pending.then(setCatalogs).catch(() => {
      pending = null; // permite reintentar en el próximo render
    });
  }, []);

  return catalogs;
}

/** Convierte una lista de strings en opciones para un <Select> de Ant Design. */
export const toOptions = (values: string[] = []) =>
  values.map((value) => ({ value, label: value }));
