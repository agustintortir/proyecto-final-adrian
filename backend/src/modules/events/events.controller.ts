import { asyncHandler } from '../../utils/asyncHandler';
import { getAuthUser } from '../../middlewares/auth';
import * as eventsService from './events.service';
import type { CreateEventInput, ListEventsQuery, UpdateEventInput } from './events.schemas';

export const list = asyncHandler(async (req, res) => {
  res.json(await eventsService.listPublicEvents(req.query as unknown as ListEventsQuery));
});

export const listMine = asyncHandler(async (req, res) => {
  res.json(await eventsService.listOrganizerEvents(getAuthUser(req).id));
});

export const getById = asyncHandler(async (req, res) => {
  // req.user puede no existir (ruta pública con optionalAuthenticate)
  res.json(await eventsService.getEventDetail(req.params.id, req.user));
});

export const create = asyncHandler(async (req, res) => {
  const event = await eventsService.createEvent(getAuthUser(req).id, req.body as CreateEventInput);
  res.status(201).json(event);
});

export const update = asyncHandler(async (req, res) => {
  const event = await eventsService.updateEvent(
    req.params.id,
    getAuthUser(req).id,
    req.body as UpdateEventInput,
  );
  res.json(event);
});

export const cancel = asyncHandler(async (req, res) => {
  res.json(await eventsService.cancelEvent(req.params.id, getAuthUser(req).id));
});

export const uploadCover = asyncHandler(async (req, res) => {
  res.json(await eventsService.updateCover(req.params.id, getAuthUser(req).id, req.file));
});
