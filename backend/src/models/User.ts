import { Schema, model, type Types } from 'mongoose';
import { INDUSTRIES, INTERESTS, USER_ROLES, type UserRole } from '../constants/catalogs';

export interface IUser {
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  company: string;
  position: string;
  industry?: string;
  interests: string[];
  bio: string;
  linkedinUrl: string;
  avatarUrl: string;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Campos "públicos" de un usuario: los que se pueden mostrar a otros usuarios.
 * NO incluye email ni passwordHash. Se usa en los populate().
 */
export const PUBLIC_USER_FIELDS =
  'name role company position industry interests bio linkedinUrl avatarUrl';

/** Tipo de un usuario populado con PUBLIC_USER_FIELDS (y opcionalmente el email). */
export type PublicUser = Pick<
  IUser,
  | 'name'
  | 'role'
  | 'company'
  | 'position'
  | 'industry'
  | 'interests'
  | 'bio'
  | 'linkedinUrl'
  | 'avatarUrl'
> & { _id: Types.ObjectId; email?: string };

const userSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: [true, 'El nombre es obligatorio'],
      trim: true,
      maxlength: 100,
    },
    email: {
      type: String,
      required: [true, 'El email es obligatorio'],
      unique: true, // crea un índice único en MongoDB: no puede haber dos usuarios con el mismo email
      lowercase: true,
      trim: true,
    },
    // select: false => nunca se trae en las consultas salvo que se pida explícitamente (+passwordHash)
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: [...USER_ROLES], required: true },
    company: { type: String, trim: true, default: '', maxlength: 100 },
    position: { type: String, trim: true, default: '', maxlength: 100 },
    industry: { type: String, enum: [...INDUSTRIES] },
    interests: [{ type: String, enum: [...INTERESTS] }],
    bio: { type: String, trim: true, default: '', maxlength: 500 },
    linkedinUrl: { type: String, trim: true, default: '' },
    avatarUrl: { type: String, default: '' },
  },
  {
    timestamps: true, // agrega createdAt y updatedAt automáticamente
    versionKey: false,
    toJSON: {
      // Doble seguridad: aunque se haya leído el hash, nunca sale en una respuesta JSON.
      transform: (_doc, ret: Record<string, unknown>) => {
        delete ret.passwordHash;
        return ret;
      },
    },
  },
);

// Índices para el directorio y las sugerencias
userSchema.index({ role: 1, industry: 1 });
userSchema.index({ interests: 1 });

export const User = model<IUser>('User', userSchema);
