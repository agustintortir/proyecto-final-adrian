import { Types } from 'mongoose';
import { Connection } from '../../models/Connection';
import { Message } from '../../models/Message';
import { findAcceptedConnectionForUser } from '../connections/connections.service';
import type { SendMessageInput } from './messages.schemas';

/** Cuántos mensajes como máximo devolvemos por conversación (los más recientes). */
const MAX_MESSAGES = 200;

/**
 * Mensajes de una conversación. Al abrirla, marca como leídos
 * los mensajes que me enviaron (readAt = ahora).
 */
export async function listMessages(connectionId: string, userId: string) {
  const connection = await findAcceptedConnectionForUser(connectionId, userId);

  await Message.updateMany(
    { connection: connection._id, sender: { $ne: userId }, readAt: null },
    { $set: { readAt: new Date() } },
  );

  const latest = await Message.find({ connection: connection._id })
    .sort({ createdAt: -1 })
    .limit(MAX_MESSAGES)
    .lean();
  return latest.reverse(); // orden cronológico para mostrar en el chat
}

export async function sendMessage(connectionId: string, userId: string, input: SendMessageInput) {
  const connection = await findAcceptedConnectionForUser(connectionId, userId);
  const message = await Message.create({
    connection: connection._id,
    sender: userId,
    content: input.content,
  });

  // Actualizamos updatedAt de la conexión para ordenar las conversaciones por actividad reciente
  await Connection.updateOne({ _id: connection._id }, { $set: { updatedAt: new Date() } });
  return message.toJSON();
}

/** Total de mensajes sin leer del usuario (para el badge del menú). */
export async function countUnread(userId: string) {
  const connections = await Connection.find({
    status: 'accepted',
    $or: [{ requester: userId }, { recipient: userId }],
  })
    .select('_id')
    .lean();

  const count = await Message.countDocuments({
    connection: { $in: connections.map((connection) => connection._id) },
    sender: { $ne: new Types.ObjectId(userId) },
    readAt: null,
  });
  return { count };
}
