/**
 * Tipos que representan las respuestas de la API.
 * Coinciden con los modelos del backend (backend/src/models).
 */

export type UserRole = 'organizer' | 'participant';
export type EventType = 'talk' | 'fair' | 'business_round';
export type EventStatus = 'draft' | 'published' | 'cancelled' | 'finished';
export type ConnectionStatus = 'pending' | 'accepted' | 'rejected';

export interface User {
  _id: string;
  name: string;
  email?: string; // solo visible para uno mismo o para contactos aceptados
  role: UserRole;
  company: string;
  position: string;
  industry?: string;
  interests: string[];
  bio: string;
  linkedinUrl: string;
  avatarUrl: string;
  createdAt?: string;
}

/** Usuario del directorio: incluye el estado de la conexión conmigo. */
export interface DirectoryUser extends User {
  connectionStatus: ConnectionStatus | 'none';
  connectionId: string | null;
}

export interface AgendaItem {
  _id: string;
  event:
    | string
    | { _id: string; title: string; location?: string; isOnline?: boolean; status?: EventStatus };
  title: string;
  description: string;
  speaker: string;
  room: string;
  startTime: string;
  endTime: string;
}

/** Nombre "NetworkingEvent" para no confundirlo con el tipo Event del navegador. */
export interface NetworkingEvent {
  _id: string;
  title: string;
  type: EventType;
  description: string;
  location: string;
  isOnline: boolean;
  startDate: string;
  endDate: string;
  capacity: number;
  coverImageUrl: string;
  status: EventStatus;
  organizer: User | string;
  tags: string[];
  registrationsCount?: number;
  createdAt: string;
}

export interface EventDetail extends NetworkingEvent {
  organizer: User;
  agenda: AgendaItem[];
  registrationsCount: number;
  availableSpots: number;
  isOwner: boolean;
  isRegistered: boolean;
}

export interface Registration {
  _id: string;
  user: User | string;
  event: NetworkingEvent | string;
  status: 'confirmed' | 'cancelled';
  registeredAt: string;
}

export interface MyRegistrations {
  registrations: (Registration & { event: NetworkingEvent })[];
  agenda: (AgendaItem & {
    event: { _id: string; title: string; location: string; isOnline: boolean };
  })[];
}

export interface EventRegistrations {
  event: { _id: string; title: string; capacity: number; startDate: string };
  registrations: (Registration & { user: User })[];
}

export interface Connection {
  _id: string;
  requester: User;
  recipient: User;
  status: ConnectionStatus;
  message: string;
  event: { _id: string; title: string } | null;
  createdAt: string;
  updatedAt: string;
  unreadCount?: number;
}

export interface Message {
  _id: string;
  connection: string;
  sender: string;
  content: string;
  readAt: string | null;
  createdAt: string;
}

export interface Suggestion {
  user: User;
  score: number;
  reasons: string[];
  breakdown: { sameIndustry: boolean; commonInterests: string[]; commonEvents: string[] };
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface Catalogs {
  industries: string[];
  interests: string[];
  eventTypes: { value: EventType; label: string }[];
  eventStatuses: { value: EventStatus; label: string }[];
}

export interface AuthResponse {
  token: string;
  user: User;
}
