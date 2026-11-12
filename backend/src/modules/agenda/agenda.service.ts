import { AgendaItem } from '../../models/AgendaItem';
import type { IEvent } from '../../models/Event';
import { badRequest, notFound } from '../../utils/AppError';
import { formatDateTime } from '../../utils/dates';
import { findEventOrFail, findOwnedEvent } from '../events/events.service';
import type { CreateAgendaItemInput, UpdateAgendaItemInput } from './agenda.schemas';

/** Regla de negocio: la sesión tiene que caer DENTRO del horario del evento y terminar después de empezar. */
function assertWithinEvent(
  event: Pick<IEvent, 'startDate' | 'endDate'>,
  startTime: Date,
  endTime: Date,
) {
  if (endTime <= startTime) {
    throw badRequest('La hora de fin debe ser posterior a la hora de inicio', 'INVALID_TIME_RANGE');
  }
  if (startTime < event.startDate || endTime > event.endDate) {
    throw badRequest(
      `La sesión debe estar dentro del horario del evento (${formatDateTime(event.startDate)} a ${formatDateTime(event.endDate)})`,
      'AGENDA_OUT_OF_RANGE',
    );
  }
}

export async function listAgenda(eventId: string) {
  await findEventOrFail(eventId);
  return AgendaItem.find({ event: eventId }).sort({ startTime: 1 }).lean();
}

export async function createAgendaItem(
  eventId: string,
  organizerId: string,
  input: CreateAgendaItemInput,
) {
  const event = await findOwnedEvent(eventId, organizerId);
  assertWithinEvent(event, input.startTime, input.endTime);
  const item = await AgendaItem.create({ ...input, event: event._id });
  return item.toJSON();
}

async function findItemOrFail(itemId: string) {
  const item = await AgendaItem.findById(itemId);
  if (!item) throw notFound('La sesión de la agenda no existe', 'AGENDA_ITEM_NOT_FOUND');
  return item;
}

export async function updateAgendaItem(
  itemId: string,
  organizerId: string,
  input: UpdateAgendaItemInput,
) {
  const item = await findItemOrFail(itemId);
  const event = await findOwnedEvent(item.event, organizerId);
  assertWithinEvent(event, input.startTime ?? item.startTime, input.endTime ?? item.endTime);
  item.set(input);
  await item.save();
  return item.toJSON();
}

export async function deleteAgendaItem(itemId: string, organizerId: string) {
  const item = await findItemOrFail(itemId);
  await findOwnedEvent(item.event, organizerId);
  await item.deleteOne();
}
