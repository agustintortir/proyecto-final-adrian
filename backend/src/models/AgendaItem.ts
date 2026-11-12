import { Schema, model, type Types } from 'mongoose';

/** Una sesión dentro de la agenda de un evento (charla, panel, pausa, etc.). */
export interface IAgendaItem {
  event: Types.ObjectId; // RELACIÓN: AgendaItem -> Event (un evento tiene N sesiones)
  title: string;
  description: string;
  speaker: string;
  room: string;
  startTime: Date;
  endTime: Date;
  createdAt: Date;
  updatedAt: Date;
}

const agendaItemSchema = new Schema<IAgendaItem>(
  {
    event: { type: Schema.Types.ObjectId, ref: 'Event', required: true },
    title: {
      type: String,
      required: [true, 'El título es obligatorio'],
      trim: true,
      maxlength: 150,
    },
    description: { type: String, trim: true, default: '', maxlength: 1000 },
    speaker: { type: String, trim: true, default: '', maxlength: 100 },
    room: { type: String, trim: true, default: '', maxlength: 100 },
    startTime: { type: Date, required: true },
    endTime: { type: Date, required: true },
  },
  { timestamps: true, versionKey: false },
);

agendaItemSchema.pre('validate', function (next) {
  if (this.startTime && this.endTime && this.endTime <= this.startTime) {
    this.invalidate('endTime', 'La hora de fin debe ser posterior a la hora de inicio');
  }
  next();
});

// La agenda siempre se consulta "por evento, ordenada por hora"
agendaItemSchema.index({ event: 1, startTime: 1 });

export const AgendaItem = model<IAgendaItem>('AgendaItem', agendaItemSchema);
