import { asyncHandler } from '../../utils/asyncHandler';
import { getAuthUser } from '../../middlewares/auth';
import * as agendaService from './agenda.service';
import type { CreateAgendaItemInput, UpdateAgendaItemInput } from './agenda.schemas';

export const list = asyncHandler(async (req, res) => {
  res.json(await agendaService.listAgenda(req.params.id));
});

export const create = asyncHandler(async (req, res) => {
  const item = await agendaService.createAgendaItem(
    req.params.id,
    getAuthUser(req).id,
    req.body as CreateAgendaItemInput,
  );
  res.status(201).json(item);
});

export const update = asyncHandler(async (req, res) => {
  const item = await agendaService.updateAgendaItem(
    req.params.itemId,
    getAuthUser(req).id,
    req.body as UpdateAgendaItemInput,
  );
  res.json(item);
});

export const remove = asyncHandler(async (req, res) => {
  await agendaService.deleteAgendaItem(req.params.itemId, getAuthUser(req).id);
  res.status(204).send();
});
