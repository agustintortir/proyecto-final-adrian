import { api } from './client';

export interface ClientErrorReport {
  message: string;
  stack?: string;
  componentStack?: string;
}

/**
 * Envía un error del navegador al backend (queda en backend/logs/error-*.log).
 * Nunca lanza excepción: si el reporte falla, no queremos generar otro error.
 */
export async function reportClientError(report: ClientErrorReport) {
  try {
    await api.post(
      '/logs/client',
      {
        message: report.message.slice(0, 2000),
        stack: report.stack?.slice(0, 10000),
        componentStack: report.componentStack?.slice(0, 10000),
        url: window.location.href.slice(0, 500),
        userAgent: navigator.userAgent.slice(0, 500),
      },
      { silent: true },
    );
  } catch {
    // ignorado a propósito
  }
}
