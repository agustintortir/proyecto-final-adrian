import { asyncHandler } from '../../utils/asyncHandler';
import { getAuthUser } from '../../middlewares/auth';
import * as messagesService from './messages.service';
import type { SendMessageInput } from './messages.schemas';

export const list = asyncHandler(async (req, res) => {
  res.json(await messagesService.listMessages(req.params.id, getAuthUser(req).id));
});

export const send = asyncHandler(async (req, res) => {
  const message = await messagesService.sendMessage(
    req.params.id,
    getAuthUser(req).id,
    req.body as SendMessageInput,
  );
  res.status(201).json(message);
});

export const unreadCount = asyncHandler(async (req, res) => {
  res.json(await messagesService.countUnread(getAuthUser(req).id));
});
