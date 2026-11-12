import type { FilterQuery, Types } from 'mongoose';
import { Event, type IEvent } from '../../models/Event';
import { AgendaItem } from '../../models/AgendaItem';
import { Registration } from '../../models/Registration';
import { PUBLIC_USER_FIELDS, type PublicUser } from '../../models/User';
import { badRequest, conflict, forbidden, notFound } from '../../utils/AppError';
import { buildPage, getSkip } from '../../utils/pagination';
import { escapeRegex } from '../../utils/text';
import { storage, type UploadedFile } from '../../services/storage';
import type { AuthUser } from '../../types/auth';
import type { CreateEventInput, ListEventsQuery, UpdateEventInput } from './events.schemas';

// ---------------------------------------------------------------------------
// Helpers reutilizados por otros módulos (agenda, inscripciones)
// ---------------------------------------------------------------------------

/** Busca un evento por id o lanza 404. */
export async function findEventOrFail(eventId: string | Types.ObjectId) {
  const event = await Event.findById(eventId);
  if (!event) throw notFound('El evento no existe', 'EVENT_NOT_FOUND');
  return event;
}

/**
 * OWNERSHIP: busca el evento y verifica que pertenezca al organizador.
 * Un organizador NO puede modificar eventos de otro (403).
 */
export async function findOwnedEvent(eventId: string | Types.ObjectId, organizerId: string) {
  const event = await findEventOrFail(eventId);
  if (event.organizer.toString() !== organizerId) {
    throw forbidden('Solo el organizador que creó el evento puede gestionarlo', 'NOT_EVENT_OWNER');
  }
  return event;
}

/** Cuenta inscripciones confirmadas por evento con UNA sola consulta (aggregate). */
export async function countConfirmedByEvent(
  eventIds: Types.ObjectId[],
): Promise<Map<string, number>> {
  if (eventIds.length === 0) return new Map();
  const rows = await Registration.aggregate<{ _id: Types.ObjectId; count: number }>([
    { $match: { event: { $in: eventIds }, status: 'confirmed' } },
    { $group: { _id: '$event', count: { $sum: 1 } } },
  ]);
  return new Map(rows.map((row) => [String(row._id), row.count]));
}

export const countConfirmed = (eventId: Types.ObjectId | string) =>
  Registration.countDocuments({ event: eventId, status: 'confirmed' });

// ---------------------------------------------------------------------------
// Casos de uso
// ---------------------------------------------------------------------------

/** Listado público con filtros (tipo, texto, rango de fechas, próximos/pasados) y paginado. */
export async function listPublicEvents(query: ListEventsQuery) {
  const now = new Date();
  const filter: FilterQuery<IEvent> = {};

  if (query.when === 'upcoming') {
    filter.status = 'published';
    filter.endDate = { $gte: now };
  } else if (query.when === 'past') {
    filter.status = { $in: ['published', 'finished'] };
    filter.endDate = { $lt: now };
  } else {
    filter.status = { $in: ['published', 'finished'] };
  }

  if (query.type) filter.type = query.type;

  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [{ title: regex }, { description: regex }, { location: regex }, { tags: regex }];
  }

  if (query.from || query.to) {
    const range: { $gte?: Date; $lte?: Date } = {};
    if (query.from) range.$gte = query.from;
    if (query.to) {
      const endOfDay = new Date(query.to);
      endOfDay.setHours(23, 59, 59, 999);
      range.$lte = endOfDay;
    }
    filter.startDate = range;
  }

  const [events, total] = await Promise.all([
    Event.find(filter)
      .sort({ startDate: query.when === 'past' ? -1 : 1 })
      .skip(getSkip(query.page, query.limit))
      .limit(query.limit)
      .populate<{ organizer: PublicUser }>('organizer', PUBLIC_USER_FIELDS)
      .lean(),
    Event.countDocuments(filter),
  ]);

  const counts = await countConfirmedByEvent(events.map((event) => event._id));
  const items = events.map((event) => ({
    ...event,
    registrationsCount: counts.get(String(event._id)) ?? 0,
  }));
  return buildPage(items, total, query.page, query.limit);
}

/** Detalle del evento: datos + organizador + agenda + cupos + si el usuario está inscripto. */
export async function getEventDetail(eventId: string, viewer?: AuthUser) {
  const event = await Event.findById(eventId)
    .populate<{ organizer: PublicUser }>('organizer', PUBLIC_USER_FIELDS)
    .lean();
  if (!event) throw notFound('El evento no existe', 'EVENT_NOT_FOUND');

  const isOwner = !!viewer && String(event.organizer._id) === viewer.id;
  // Los borradores solo los ve su organizador
  if (event.status === 'draft' && !isOwner)
    throw notFound('El evento no existe', 'EVENT_NOT_FOUND');

  const [agenda, registrationsCount, myRegistration] = await Promise.all([
    AgendaItem.find({ event: event._id }).sort({ startTime: 1 }).lean(),
    countConfirmed(event._id),
    viewer
      ? Registration.findOne({ event: event._id, user: viewer.id, status: 'confirmed' }).lean()
      : null,
  ]);

  return {
    ...event,
    agenda,
    registrationsCount,
    availableSpots: Math.max(event.capacity - registrationsCount, 0),
    isOwner,
    isRegistered: !!myRegistration,
  };
}

export async function createEvent(organizerId: string, input: CreateEventInput) {
  const event = await Event.create({ ...input, organizer: organizerId });
  return event.toJSON();
}

export async function updateEvent(eventId: string, organizerId: string, input: UpdateEventInput) {
  const event = await findOwnedEvent(eventId, organizerId);
  if (event.status === 'cancelled') {
    throw conflict('No se puede editar un evento cancelado', 'EVENT_CANCELLED');
  }

  const newStart = input.startDate ?? event.startDate;
  const newEnd = input.endDate ?? event.endDate;
  if (newEnd <= newStart) {
    throw badRequest('La fecha de fin debe ser posterior a la fecha de inicio', 'INVALID_DATES');
  }

  // El cupo no puede quedar por debajo de los inscriptos actuales
  if (input.capacity !== undefined) {
    const registered = await countConfirmed(event._id);
    if (input.capacity < registered) {
      throw badRequest(
        `El cupo no puede ser menor a la cantidad de inscriptos actuales (${registered})`,
        'CAPACITY_BELOW_REGISTRATIONS',
      );
    }
  }

  // Si cambian las fechas, la agenda tiene que seguir entrando en el nuevo horario
  if (input.startDate || input.endDate) {
    const outOfRange = await AgendaItem.countDocuments({
      event: event._id,
      $or: [{ startTime: { $lt: newStart } }, { endTime: { $gt: newEnd } }],
    });
    if (outOfRange > 0) {
      throw badRequest(
        `Hay ${outOfRange} sesión(es) de la agenda fuera del nuevo horario. Ajustalas primero.`,
        'AGENDA_OUT_OF_RANGE',
      );
    }
  }

  event.set(input);
  await event.save();
  return event.toJSON();
}

/** "Borrar" un evento = cancelarlo (borrado lógico: se conserva el historial de inscriptos). */
export async function cancelEvent(eventId: string, organizerId: string) {
  const event = await findOwnedEvent(eventId, organizerId);
  event.status = 'cancelled';
  await event.save();
  return event.toJSON();
}

export async function updateCover(
  eventId: string,
  organizerId: string,
  file: UploadedFile | undefined,
) {
  if (!file) throw badRequest('Adjuntá una imagen en el campo "image"', 'FILE_REQUIRED');
  const event = await findOwnedEvent(eventId, organizerId);
  const previousUrl = event.coverImageUrl;

  event.coverImageUrl = await storage.upload(file, 'covers');
  await event.save();

  if (previousUrl) await storage.delete(previousUrl);
  return event.toJSON();
}

/** Eventos del organizador logueado (todos los estados) con su cantidad de inscriptos. */
export async function listOrganizerEvents(organizerId: string) {
  const events = await Event.find({ organizer: organizerId }).sort({ startDate: -1 }).lean();
  const counts = await countConfirmedByEvent(events.map((event) => event._id));
  return events.map((event) => ({
    ...event,
    registrationsCount: counts.get(String(event._id)) ?? 0,
  }));
}
