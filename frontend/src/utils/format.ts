import dayjs from 'dayjs';
import 'dayjs/locale/es';
import relativeTime from 'dayjs/plugin/relativeTime';

// dayjs en español para toda la aplicación
dayjs.locale('es');
dayjs.extend(relativeTime);

/** "martes 18 de noviembre, 18:00" */
export const formatDateTime = (date: string | Date) =>
  dayjs(date).format('dddd D [de] MMMM, HH:mm');

/** "18/11/2026" */
export const formatDate = (date: string | Date) => dayjs(date).format('DD/MM/YYYY');

/** "18/11/2026 18:00" */
export const formatShortDateTime = (date: string | Date) => dayjs(date).format('DD/MM/YYYY HH:mm');

/** "18:00" */
export const formatTime = (date: string | Date) => dayjs(date).format('HH:mm');

/** "hace 5 minutos" */
export const fromNow = (date: string | Date) => dayjs(date).fromNow();

/** Rango del evento: si es el mismo día "martes 18 de noviembre, 09:00 a 18:00". */
export function formatEventRange(start: string, end: string) {
  const s = dayjs(start);
  const e = dayjs(end);
  if (s.isSame(e, 'day')) return `${formatDateTime(start)} a ${e.format('HH:mm')}`;
  return `${formatDateTime(start)} al ${formatDateTime(end)}`;
}

/** Iniciales para el avatar: "Lucía Fernández" -> "LF" */
export const initials = (name: string) =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
