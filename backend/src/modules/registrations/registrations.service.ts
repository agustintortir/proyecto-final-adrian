import { Registration } from '../../models/Registration';
import { AgendaItem } from '../../models/AgendaItem';
import type { IEvent } from '../../models/Event';
import type { IUser } from '../../models/User';
import { badRequest, conflict, notFound } from '../../utils/AppError';
import { formatDateTime } from '../../utils/dates';
import { slugify } from '../../utils/text';
import { toCsv, toXlsx, type ExportColumn } from '../../utils/exporters';
import { countConfirmed, findEventOrFail, findOwnedEvent } from '../events/events.service';
import type { ExportQuery } from './registrations.schemas';

/**
 * Inscribe al participante en el evento. Reglas de negocio:
 *  - el evento tiene que estar publicado (no borrador, cancelado ni finalizado)
 *  - el evento no puede haber terminado
 *  - no puede estar inscripto dos veces (409)
 *  - no se puede superar el cupo (409)
 */
export async function registerToEvent(eventId: string, userId: string) {
  const event = await findEventOrFail(eventId);

  if (event.status === 'cancelled') throw conflict('El evento fue cancelado', 'EVENT_CANCELLED');
  if (event.status === 'finished' || event.endDate < new Date()) {
    throw conflict('El evento ya finalizó', 'EVENT_FINISHED');
  }
  if (event.status !== 'published') {
    throw badRequest('El evento todavía no está publicado', 'EVENT_NOT_PUBLISHED');
  }

  const existing = await Registration.findOne({ user: userId, event: event._id });
  if (existing?.status === 'confirmed') {
    throw conflict('Ya estás inscripto en este evento', 'ALREADY_REGISTERED');
  }

  // 1) Chequeo rápido: si ya está lleno, cortamos acá con un mensaje claro.
  const registered = await countConfirmed(event._id);
  if (registered >= event.capacity) {
    throw conflict('No quedan cupos disponibles para este evento', 'EVENT_FULL');
  }

  // 2) "Reservamos" el lugar: guardamos la inscripción.
  //    Si se había inscripto y canceló, reactivamos la misma (el índice único no permite otra).
  const registration =
    existing ?? new Registration({ user: userId, event: event._id, status: 'confirmed' });
  registration.status = 'confirmed';
  registration.registeredAt = new Date();
  await registration.save();

  // 3) Verificación ANTI-CARRERA: si varias personas se inscribieron al mismo tiempo por el
  //    último lugar, todas pasaron el chequeo del paso 1. Ahora cada una cuenta cuántas
  //    inscripciones confirmadas llegaron ANTES que la suya (por fecha y, si empatan, por _id).
  //    Solo las primeras "capacity" se quedan con el lugar; las demás se deshacen.
  //    Así el cupo nunca se supera, aunque lleguen muchas requests juntas.
  const arrivedBefore = await Registration.countDocuments({
    event: event._id,
    status: 'confirmed',
    $or: [
      { registeredAt: { $lt: registration.registeredAt } },
      { registeredAt: registration.registeredAt, _id: { $lt: registration._id } },
    ],
  });
  if (arrivedBefore >= event.capacity) {
    registration.status = 'cancelled';
    await registration.save();
    throw conflict('No quedan cupos disponibles para este evento', 'EVENT_FULL');
  }

  return registration.toJSON();
}

export async function cancelRegistration(eventId: string, userId: string) {
  const registration = await Registration.findOne({
    user: userId,
    event: eventId,
    status: 'confirmed',
  });
  if (!registration) throw notFound('No estás inscripto en este evento', 'REGISTRATION_NOT_FOUND');
  registration.status = 'cancelled';
  await registration.save();
  return registration.toJSON();
}

/** "Mis eventos": inscripciones confirmadas + agenda consolidada de todos esos eventos. */
export async function listMyRegistrations(userId: string) {
  const registrations = await Registration.find({ user: userId, status: 'confirmed' })
    .populate<{ event: IEvent & { _id: unknown } }>({
      path: 'event',
      populate: { path: 'organizer', select: 'name company' },
    })
    .sort({ registeredAt: -1 })
    .lean();

  // Si un evento se hubiera borrado de la base, su inscripción queda con event = null: la ignoramos.
  const valid = registrations.filter((registration) => registration.event);
  const eventIds = valid.map((registration) => registration.event._id);

  const agenda = await AgendaItem.find({ event: { $in: eventIds } })
    .populate('event', 'title location isOnline status')
    .sort({ startTime: 1 })
    .lean();

  return { registrations: valid, agenda };
}

type RegistrantRow = {
  name: string;
  email: string;
  company: string;
  position: string;
  industry: string;
  interests: string;
  registeredAt: string;
};

const EXPORT_COLUMNS: ExportColumn<RegistrantRow>[] = [
  { header: 'Nombre', key: 'name', width: 28 },
  { header: 'Email', key: 'email', width: 32 },
  { header: 'Empresa', key: 'company', width: 24 },
  { header: 'Cargo', key: 'position', width: 26 },
  { header: 'Rubro', key: 'industry', width: 18 },
  { header: 'Intereses', key: 'interests', width: 40 },
  { header: 'Fecha de inscripción', key: 'registeredAt', width: 20 },
];

/** Inscriptos confirmados de un evento (solo para su organizador). */
export async function listEventRegistrations(eventId: string, organizerId: string) {
  const event = await findOwnedEvent(eventId, organizerId);
  const registrations = await Registration.find({ event: event._id, status: 'confirmed' })
    .populate<{ user: IUser & { _id: unknown } }>(
      'user',
      'name email company position industry interests avatarUrl',
    )
    .sort({ registeredAt: 1 })
    .lean();

  return {
    event: {
      _id: event._id,
      title: event.title,
      capacity: event.capacity,
      startDate: event.startDate,
    },
    registrations: registrations.filter((registration) => registration.user),
  };
}

/** Arma el archivo de inscriptos (CSV o XLSX) para descargar. */
export async function exportEventRegistrations(
  eventId: string,
  organizerId: string,
  format: ExportQuery['format'],
) {
  const { event, registrations } = await listEventRegistrations(eventId, organizerId);

  const rows: RegistrantRow[] = registrations.map(({ user, registeredAt }) => ({
    name: user.name,
    email: user.email,
    company: user.company ?? '',
    position: user.position ?? '',
    industry: user.industry ?? '',
    interests: (user.interests ?? []).join(', '),
    registeredAt: formatDateTime(registeredAt),
  }));

  const baseName = `inscriptos-${slugify(event.title)}`;
  if (format === 'xlsx') {
    return {
      filename: `${baseName}.xlsx`,
      contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      buffer: await toXlsx('Inscriptos', EXPORT_COLUMNS, rows),
    };
  }
  return {
    filename: `${baseName}.csv`,
    contentType: 'text/csv; charset=utf-8',
    buffer: toCsv(EXPORT_COLUMNS, rows),
  };
}
