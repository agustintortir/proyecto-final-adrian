import { Schema, model, type Types } from 'mongoose';
import { REGISTRATION_STATUSES, type RegistrationStatus } from '../constants/catalogs';

/**
 * Inscripción de un participante a un evento.
 * Es la "tabla intermedia" de la relación N a N entre User y Event.
 */
export interface IRegistration {
  user: Types.ObjectId;
  event: Types.ObjectId;
  status: RegistrationStatus;
  registeredAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const registrationSchema = new Schema<IRegistration>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    event: { type: Schema.Types.ObjectId, ref: 'Event', required: true },
    status: { type: String, enum: [...REGISTRATION_STATUSES], default: 'confirmed' },
    registeredAt: { type: Date, default: Date.now },
  },
  { timestamps: true, versionKey: false },
);

// Índice ÚNICO compuesto: un usuario no puede tener dos inscripciones al mismo evento.
// Aunque el service ya lo controla, la base de datos es la última barrera (evita duplicados por concurrencia).
registrationSchema.index({ user: 1, event: 1 }, { unique: true });
registrationSchema.index({ event: 1, status: 1 });

export const Registration = model<IRegistration>('Registration', registrationSchema);
