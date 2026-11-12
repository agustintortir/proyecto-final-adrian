import type { FilterQuery } from 'mongoose';
import { User, PUBLIC_USER_FIELDS, type IUser } from '../../models/User';
import { Connection, buildPairKey } from '../../models/Connection';
import { badRequest, notFound } from '../../utils/AppError';
import { buildPage, getSkip } from '../../utils/pagination';
import { escapeRegex } from '../../utils/text';
import { storage, type UploadedFile } from '../../services/storage';
import type { DirectoryQuery, UpdateMeInput } from './users.schemas';

async function findUserOrFail(userId: string) {
  const user = await User.findById(userId);
  if (!user) throw notFound('Usuario no encontrado', 'USER_NOT_FOUND');
  return user;
}

export async function getMe(userId: string) {
  const user = await findUserOrFail(userId);
  return user.toJSON();
}

export async function updateMe(userId: string, input: UpdateMeInput) {
  const user = await findUserOrFail(userId);
  const { industry, ...rest } = input;
  user.set(rest);
  // industry "" significa "sin rubro": se borra el campo (undefined) en lugar de guardar un texto vacío
  if (industry !== undefined) user.set('industry', industry === '' ? undefined : industry);
  await user.save();
  return user.toJSON();
}

/** Sube la foto de perfil (S3 o local) y borra la anterior. */
export async function updateAvatar(userId: string, file: UploadedFile | undefined) {
  if (!file) throw badRequest('Adjuntá una imagen en el campo "image"', 'FILE_REQUIRED');
  const user = await findUserOrFail(userId);
  const previousUrl = user.avatarUrl;

  user.avatarUrl = await storage.upload(file, 'avatars');
  await user.save();

  if (previousUrl) await storage.delete(previousUrl);
  return user.toJSON();
}

/**
 * Perfil público de otro usuario. El email solo se muestra si ya son contactos
 * (conexión aceptada) o si es el propio perfil.
 */
export async function getPublicProfile(userId: string, viewerId: string) {
  const user = await User.findById(userId).select(`${PUBLIC_USER_FIELDS} email`).lean();
  if (!user) throw notFound('Usuario no encontrado', 'USER_NOT_FOUND');

  const connection = await Connection.findOne({ pairKey: buildPairKey(viewerId, userId) }).lean();
  const canSeeEmail = viewerId === userId || connection?.status === 'accepted';

  const { email, ...publicData } = user;
  return {
    ...publicData,
    ...(canSeeEmail ? { email } : {}),
    connectionStatus: connection?.status ?? 'none',
    connectionId: connection?._id ?? null,
  };
}

/**
 * Directorio de participantes con búsqueda y filtros, paginado.
 * Agrega a cada usuario el estado de la conexión con quien consulta (para mostrar el botón correcto).
 */
export async function listDirectory(viewerId: string, query: DirectoryQuery) {
  const filter: FilterQuery<IUser> = { role: 'participant', _id: { $ne: viewerId } };
  if (query.industry) filter.industry = query.industry;
  if (query.interest) filter.interests = query.interest;
  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [{ name: regex }, { company: regex }, { position: regex }];
  }

  const [users, total] = await Promise.all([
    User.find(filter)
      .select(PUBLIC_USER_FIELDS)
      .sort({ name: 1 })
      .skip(getSkip(query.page, query.limit))
      .limit(query.limit)
      .lean(),
    User.countDocuments(filter),
  ]);

  // Estado de conexión de cada usuario listado respecto de quien consulta
  const pairKeys = users.map((user) => buildPairKey(viewerId, user._id));
  const connections = await Connection.find({ pairKey: { $in: pairKeys } })
    .select('pairKey status')
    .lean();
  const statusByPair = new Map(connections.map((c) => [c.pairKey, c]));

  const items = users.map((user) => {
    const connection = statusByPair.get(buildPairKey(viewerId, user._id));
    return {
      ...user,
      connectionStatus: connection?.status ?? 'none',
      connectionId: connection?._id ?? null,
    };
  });

  return buildPage(items, total, query.page, query.limit);
}
