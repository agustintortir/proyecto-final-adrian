/**
 * Zona horaria usada para mostrar fechas generadas en el servidor
 * (exportaciones CSV/Excel, mensajes de error). El servidor en la nube corre en UTC,
 * por eso la fijamos explícitamente.
 */
export const APP_TIMEZONE = 'America/Argentina/Buenos_Aires';

const dateTimeFormatter = new Intl.DateTimeFormat('es-AR', {
  dateStyle: 'short',
  timeStyle: 'short',
  hourCycle: 'h23',
  timeZone: APP_TIMEZONE,
});

/** Date -> "12/11/26, 18:30" */
export const formatDateTime = (date: Date) => dateTimeFormatter.format(date);
