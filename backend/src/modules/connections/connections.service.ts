import { Types, type FilterQuery } from 'mongoose';
import { Connection, buildPairKey, type IConnection } from '../../models/Connection';
import { Message } from '../../models/Message';
import { User, PUBLIC_USER_FIELDS, type PublicUser } from '../../models/User';
import { badRequest, conflict, forbidden, notFound } from '../../utils/AppError';
import { findEventOrFail } from '../events/events.service';
import type {
  CreateConnectionInput,
  ListConnectionsQuery,
  RespondConnectionInput,
} from './connections.schemas';

// En las conexiones traemos también el email, pero solo lo dejamos visible si están conectados.
const CONNECTION_USER_FIELDS = `${PUBLIC_USER_FIELDS} email`;

type PopulatedConnection = Omit<IConnection, 'requester' | 'recipient' | 'event'> & {
  _id: Types.ObjectId;
  requester: PublicUser;
  recipient: PublicUser;
  event: { _id: Types.ObjectId; title: string } | null;
};

function findPopulated(filter: FilterQuery<IConnection>) {
  return Connection.find(filter)
    .populate<{
      requester: PublicUser;
      recipient: PublicUser;
      event: PopulatedConnection['event'];
    }>([
      { path: 'requester', select: CONNECTION_USER_FIELDS },
      { path: 'recipient', select: CONNECTION_USER_FIELDS },
      { path: 'event', select: 'title' },
    ])
    .lean<PopulatedConnection[]>();
}

/** Privacidad: el email del otro solo se ve cuando la conexión fue aceptada. */
function hideEmailIfNotAccepted(connection: PopulatedConnection): PopulatedConnection {
  if (connection.status === 'accepted') return connection;
  const { email: _requesterEmail, ...requester } = connection.requester;
  const { email: _recipientEmail, ...recipient } = connection.recipient;
  return { ...connection, requester, recipient };
}

/** Enviar solicitud de contacto. */
export async function createConnection(requesterId: string, input: CreateConnectionInput) {
  if (input.recipientId === requesterId) {
    throw badRequest('No podés conectarte con vos mismo', 'SELF_CONNECTION');
  }

  const recipient = await User.findById(input.recipientId).lean();
  if (!recipient) throw notFound('El usuario no existe', 'USER_NOT_FOUND');
  if (recipient.role !== 'participant') {
    throw badRequest('Solo podés conectarte con participantes', 'INVALID_RECIPIENT');
  }

  // Evita duplicados en CUALQUIER dirección (A->B o B->A) gracias a pairKey
  const existing = await Connection.findOne({
    pairKey: buildPairKey(requesterId, input.recipientId),
  }).lean();
  if (existing) {
    const messages: Record<IConnection['status'], string> = {
      pending: 'Ya hay una solicitud pendiente con esta persona',
      accepted: 'Ya están conectados',
      rejected: 'Ya hubo una solicitud con esta persona y fue rechazada',
    };
    throw conflict(messages[existing.status], 'CONNECTION_EXISTS');
  }

  if (input.eventId) await findEventOrFail(input.eventId);

  const connection = await Connection.create({
    requester: requesterId,
    recipient: input.recipientId,
    message: input.message,
    event: input.eventId ?? null,
  });

  const [populated] = await findPopulated({ _id: connection._id });
  return hideEmailIfNotAccepted(populated);
}

/** Listar conexiones del usuario (filtrando por estado y dirección), con mensajes sin leer. */
export async function listConnections(userId: string, query: ListConnectionsQuery) {
  const filter: FilterQuery<IConnection> = {};
  if (query.direction === 'received') filter.recipient = userId;
  else if (query.direction === 'sent') filter.requester = userId;
  else filter.$or = [{ requester: userId }, { recipient: userId }];
  if (query.status) filter.status = query.status;

  const connections = await findPopulated(filter).sort({ updatedAt: -1 });

  // Cantidad de mensajes sin leer por conexión (los que me enviaron y no abrí)
  const unreadRows = await Message.aggregate<{ _id: Types.ObjectId; count: number }>([
    {
      $match: {
        connection: { $in: connections.map((connection) => connection._id) },
        // En aggregate Mongoose no convierte strings a ObjectId: lo hacemos a mano
        sender: { $ne: new Types.ObjectId(userId) },
        readAt: null,
      },
    },
    { $group: { _id: '$connection', count: { $sum: 1 } } },
  ]);
  const unreadByConnection = new Map(unreadRows.map((row) => [String(row._id), row.count]));

  return connections.map((connection) => ({
    ...hideEmailIfNotAccepted(connection),
    unreadCount: unreadByConnection.get(String(connection._id)) ?? 0,
  }));
}

/** Aceptar o rechazar: solo el DESTINATARIO y solo si está pendiente. */
export async function respondConnection(
  connectionId: string,
  userId: string,
  input: RespondConnectionInput,
) {
  const connection = await Connection.findById(connectionId);
  if (!connection) throw notFound('La solicitud no existe', 'CONNECTION_NOT_FOUND');
  if (String(connection.recipient) !== userId) {
    throw forbidden('Solo el destinatario puede responder la solicitud', 'NOT_RECIPIENT');
  }
  if (connection.status !== 'pending') {
    throw conflict('La solicitud ya fue respondida', 'CONNECTION_ALREADY_RESPONDED');
  }

  connection.status = input.status;
  connection.respondedAt = new Date();
  await connection.save();

  const [populated] = await findPopulated({ _id: connection._id });
  return hideEmailIfNotAccepted(populated);
}

/**
 * Verifica que el usuario sea parte de la conexión y que esté ACEPTADA.
 * Lo usa el módulo de mensajes: solo se puede chatear con contactos aceptados.
 */
export async function findAcceptedConnectionForUser(connectionId: string, userId: string) {
  const connection = await Connection.findById(connectionId).lean();
  if (!connection) throw notFound('La conversación no existe', 'CONNECTION_NOT_FOUND');
  const isMember =
    String(connection.requester) === userId || String(connection.recipient) === userId;
  if (!isMember) throw forbidden('No formás parte de esta conversación', 'NOT_CONNECTION_MEMBER');
  if (connection.status !== 'accepted') {
    throw forbidden(
      'Solo podés enviar mensajes a contactos que aceptaron tu solicitud',
      'CONNECTION_NOT_ACCEPTED',
    );
  }
  return connection;
}
