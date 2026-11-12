import { asyncHandler } from '../../utils/asyncHandler';
import { getAuthUser } from '../../middlewares/auth';
import * as networkingService from './networking.service';
import type { SuggestionsQuery } from './networking.schemas';

export const suggestions = asyncHandler(async (req, res) => {
  const query = req.query as unknown as SuggestionsQuery;
  res.json(await networkingService.getSuggestions(getAuthUser(req).id, query));
});
