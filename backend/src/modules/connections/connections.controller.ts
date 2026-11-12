import { asyncHandler } from '../../utils/asyncHandler';
import { getAuthUser } from '../../middlewares/auth';
import * as connectionsService from './connections.service';
import type {
  CreateConnectionInput,
  ListConnectionsQuery,
  RespondConnectionInput,
} from './connections.schemas';

export const create = asyncHandler(async (req, res) => {
  const connection = await connectionsService.createConnection(
    getAuthUser(req).id,
    req.body as CreateConnectionInput,
  );
  res.status(201).json(connection);
});

export const list = asyncHandler(async (req, res) => {
  const query = req.query as unknown as ListConnectionsQuery;
  res.json(await connectionsService.listConnections(getAuthUser(req).id, query));
});

export const respond = asyncHandler(async (req, res) => {
  const connection = await connectionsService.respondConnection(
    req.params.id,
    getAuthUser(req).id,
    req.body as RespondConnectionInput,
  );
  res.json(connection);
});
