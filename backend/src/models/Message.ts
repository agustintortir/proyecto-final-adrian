import { Schema, model, type Types } from 'mongoose';

/** Mensaje dentro de una conexión aceptada (relación Message -> Connection). */
export interface IMessage {
  connection: Types.ObjectId;
  sender: Types.ObjectId;
  content: string;
  readAt: Date | null; // null = todavía no lo leyó el destinatario
  createdAt: Date;
  updatedAt: Date;
}

const messageSchema = new Schema<IMessage>(
  {
    connection: { type: Schema.Types.ObjectId, ref: 'Connection', required: true },
    sender: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    content: {
      type: String,
      required: [true, 'El mensaje no puede estar vacío'],
      trim: true,
      maxlength: 2000,
    },
    readAt: { type: Date, default: null },
  },
  { timestamps: true, versionKey: false },
);

messageSchema.index({ connection: 1, createdAt: 1 });

export const Message = model<IMessage>('Message', messageSchema);
