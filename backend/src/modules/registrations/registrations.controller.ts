import { asyncHandler } from '../../utils/asyncHandler';
import { getAuthUser } from '../../middlewares/auth';
import * as registrationsService from './registrations.service';
import type { ExportQuery } from './registrations.schemas';

export const register = asyncHandler(async (req, res) => {
  const registration = await registrationsService.registerToEvent(
    req.params.id,
    getAuthUser(req).id,
  );
  res.status(201).json(registration);
});

export const cancel = asyncHandler(async (req, res) => {
  res.json(await registrationsService.cancelRegistration(req.params.id, getAuthUser(req).id));
});

export const listMine = asyncHandler(async (req, res) => {
  res.json(await registrationsService.listMyRegistrations(getAuthUser(req).id));
});

export const listByEvent = asyncHandler(async (req, res) => {
  res.json(await registrationsService.listEventRegistrations(req.params.id, getAuthUser(req).id));
});

/** Descarga del listado: se envía como archivo adjunto (Content-Disposition). */
export const exportByEvent = asyncHandler(async (req, res) => {
  const { format } = req.query as unknown as ExportQuery;
  const file = await registrationsService.exportEventRegistrations(
    req.params.id,
    getAuthUser(req).id,
    format,
  );
  res.setHeader('Content-Type', file.contentType);
  res.setHeader('Content-Disposition', `attachment; filename="${file.filename}"`);
  res.send(file.buffer);
});
