import { asyncHandler } from '../../utils/asyncHandler';
import { getAuthUser } from '../../middlewares/auth';
import * as usersService from './users.service';
import type { DirectoryQuery, UpdateMeInput } from './users.schemas';

export const getMe = asyncHandler(async (req, res) => {
  res.json(await usersService.getMe(getAuthUser(req).id));
});

export const updateMe = asyncHandler(async (req, res) => {
  res.json(await usersService.updateMe(getAuthUser(req).id, req.body as UpdateMeInput));
});

export const uploadAvatar = asyncHandler(async (req, res) => {
  res.json(await usersService.updateAvatar(getAuthUser(req).id, req.file));
});

export const getById = asyncHandler(async (req, res) => {
  res.json(await usersService.getPublicProfile(req.params.id, getAuthUser(req).id));
});

export const list = asyncHandler(async (req, res) => {
  const query = req.query as unknown as DirectoryQuery;
  res.json(await usersService.listDirectory(getAuthUser(req).id, query));
});
