import { Schema, model, type Types } from 'mongoose';
import { CONNECTION_STATUSES, type ConnectionStatus } from '../constants/catalogs';

/** Solicitud de contacto entre dos participantes (relación User <-> User). */
export interface IConnection {
  requester: Types.ObjectId; // quien envía la solicitud
  recipient: Types.ObjectId; // quien la recibe (y puede aceptarla o rechazarla)
  status: ConnectionStatus;
  message: string; // mensaje opcional de presentación
  event?: Types.ObjectId | null; // opcional: "nos conocimos en..."
  pairKey: string; // clave del par de usuarios, igual sin importar quién envió
  respondedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Arma una clave única para el PAR de usuarios, ordenando los ids.
 * buildPairKey(A, B) === buildPairKey(B, A)  ->  así el índice único evita duplicados
 * "en cualquier dirección" (A->B y B->A).
 */
export const buildPairKey = (userA: string | Types.ObjectId, userB: string | Types.ObjectId) =>
  [String(userA), String(userB)].sort().join('_');

const connectionSchema = new Schema<IConnection>(
  {
    requester: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    recipient: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    status: { type: String, enum: [...CONNECTION_STATUSES], default: 'pending' },
    message: { type: String, trim: true, default: '', maxlength: 500 },
    event: { type: Schema.Types.ObjectId, ref: 'Event', default: null },
    pairKey: { type: String, required: true, unique: true },
    respondedAt: { type: Date, default: null },
  },
  { timestamps: true, versionKey: false },
);

// Calculamos pairKey automáticamente antes de validar y evitamos la auto-conexión.
connectionSchema.pre('validate', function (next) {
  if (this.requester && this.recipient) {
    if (String(this.requester) === String(this.recipient)) {
      this.invalidate('recipient', 'No podés conectarte con vos mismo');
    }
    this.pairKey = buildPairKey(this.requester, this.recipient);
  }
  next();
});

connectionSchema.index({ requester: 1, status: 1 });
connectionSchema.index({ recipient: 1, status: 1 });

export const Connection = model<IConnection>('Connection', connectionSchema);
