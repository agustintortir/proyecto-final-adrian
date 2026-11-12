import type { FilterQuery, Types } from 'mongoose';
import { User, PUBLIC_USER_FIELDS, type IUser, type PublicUser } from '../../models/User';
import { Registration } from '../../models/Registration';
import { Connection } from '../../models/Connection';
import { notFound } from '../../utils/AppError';
import type { SuggestionsQuery } from './networking.schemas';

/**
 * ALGORITMO DE SUGERENCIAS (explicable, sin "magia"):
 *
 *   score = 3 x (mismo rubro) + 2 x (cantidad de intereses en común) + 1 x (cantidad de eventos en común)
 *
 * - Excluye al propio usuario y a quienes ya tienen una conexión con él (pendiente, aceptada o rechazada).
 * - Solo sugiere participantes con score > 0, ordenados de mayor a menor.
 * - Devuelve el "motivo" de cada sugerencia en lenguaje natural.
 *
 * Para cambiar la importancia de cada criterio, modificá estos pesos:
 */
export const SCORE_WEIGHTS = {
  sameIndustry: 3,
  commonInterest: 2,
  commonEvent: 1,
};

export interface Suggestion {
  user: PublicUser;
  score: number;
  reasons: string[];
  breakdown: { sameIndustry: boolean; commonInterests: string[]; commonEvents: string[] };
}

export async function getSuggestions(
  userId: string,
  query: SuggestionsQuery,
): Promise<Suggestion[]> {
  const me = await User.findById(userId).lean();
  if (!me) throw notFound('Usuario no encontrado', 'USER_NOT_FOUND');

  // 1) Eventos a los que estoy inscripto (id -> título)
  const myRegistrations = await Registration.find({ user: userId, status: 'confirmed' })
    .populate<{ event: { _id: Types.ObjectId; title: string } | null }>('event', 'title')
    .lean();
  const myEvents = new Map<string, string>();
  for (const registration of myRegistrations) {
    if (registration.event) myEvents.set(String(registration.event._id), registration.event.title);
  }

  // 2) Personas con las que ya tengo una conexión (en cualquier estado) -> se excluyen
  const myConnections = await Connection.find({
    $or: [{ requester: userId }, { recipient: userId }],
  })
    .select('requester recipient')
    .lean();
  const excludedIds = new Set<string>([userId]);
  for (const connection of myConnections) {
    excludedIds.add(String(connection.requester));
    excludedIds.add(String(connection.recipient));
  }

  // 3) Candidatos: participantes no excluidos (y si se pidió, solo inscriptos del evento indicado)
  const idFilter: { $nin: string[]; $in?: Types.ObjectId[] } = { $nin: [...excludedIds] };
  if (query.eventId) {
    const eventRegistrations = await Registration.find({
      event: query.eventId,
      status: 'confirmed',
    })
      .select('user')
      .lean();
    idFilter.$in = eventRegistrations.map((registration) => registration.user);
  }
  const candidateFilter: FilterQuery<IUser> = { role: 'participant', _id: idFilter };
  const candidates = await User.find(candidateFilter)
    .select(PUBLIC_USER_FIELDS)
    .lean<PublicUser[]>();

  // 4) Eventos en común: inscripciones de los candidatos a MIS eventos (una sola consulta)
  const sharedRegistrations = await Registration.find({
    user: { $in: candidates.map((candidate) => candidate._id) },
    event: { $in: [...myEvents.keys()] },
    status: 'confirmed',
  })
    .select('user event')
    .lean();
  const commonEventsByUser = new Map<string, string[]>();
  for (const registration of sharedRegistrations) {
    const key = String(registration.user);
    const titles = commonEventsByUser.get(key) ?? [];
    titles.push(myEvents.get(String(registration.event)) ?? 'Evento');
    commonEventsByUser.set(key, titles);
  }

  // 5) Cálculo del score y de los motivos
  const myInterests = new Set(me.interests ?? []);
  const suggestions = candidates.map((candidate): Suggestion => {
    const sameIndustry = !!me.industry && candidate.industry === me.industry;
    const commonInterests = (candidate.interests ?? []).filter((interest) =>
      myInterests.has(interest),
    );
    const commonEvents = commonEventsByUser.get(String(candidate._id)) ?? [];

    const score =
      (sameIndustry ? SCORE_WEIGHTS.sameIndustry : 0) +
      commonInterests.length * SCORE_WEIGHTS.commonInterest +
      commonEvents.length * SCORE_WEIGHTS.commonEvent;

    const reasons: string[] = [];
    if (sameIndustry) reasons.push(`Mismo rubro: ${candidate.industry}`);
    if (commonInterests.length === 1) reasons.push(`1 interés en común: ${commonInterests[0]}`);
    if (commonInterests.length > 1) {
      reasons.push(`${commonInterests.length} intereses en común: ${commonInterests.join(', ')}`);
    }
    if (commonEvents.length === 1) reasons.push(`Ambos inscriptos en ${commonEvents[0]}`);
    if (commonEvents.length > 1) {
      reasons.push(`${commonEvents.length} eventos en común: ${commonEvents.join(', ')}`);
    }

    return {
      user: candidate,
      score,
      reasons,
      breakdown: { sameIndustry, commonInterests, commonEvents },
    };
  });

  return suggestions
    .filter((suggestion) => suggestion.score > 0)
    .sort((a, b) => b.score - a.score || a.user.name.localeCompare(b.user.name))
    .slice(0, query.limit);
}
