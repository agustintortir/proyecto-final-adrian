import { Schema, model, type Types } from 'mongoose';
import {
  EVENT_STATUSES,
  EVENT_TYPES,
  type EventStatus,
  type EventType,
} from '../constants/catalogs';

export interface IEvent {
  title: string;
  type: EventType;
  description: string;
  location: string;
  isOnline: boolean;
  startDate: Date;
  endDate: Date;
  capacity: number;
  coverImageUrl: string;
  status: EventStatus;
  organizer: Types.ObjectId; // RELACIÓN: Event -> User (el organizador que lo creó)
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
}

const eventSchema = new Schema<IEvent>(
  {
    title: {
      type: String,
      required: [true, 'El título es obligatorio'],
      trim: true,
      maxlength: 150,
    },
    type: { type: String, enum: [...EVENT_TYPES], required: true },
    description: { type: String, required: true, trim: true, maxlength: 5000 },
    location: { type: String, required: true, trim: true, maxlength: 200 },
    isOnline: { type: Boolean, default: false },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    capacity: { type: Number, required: true, min: [1, 'El cupo mínimo es 1'] },
    coverImageUrl: { type: String, default: '' },
    status: { type: String, enum: [...EVENT_STATUSES], default: 'published' },
    organizer: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    tags: [{ type: String, trim: true }],
  },
  { timestamps: true, versionKey: false },
);

// Validación a nivel de modelo: la fecha de fin tiene que ser posterior a la de inicio.
eventSchema.pre('validate', function (next) {
  if (this.startDate && this.endDate && this.endDate <= this.startDate) {
    this.invalidate('endDate', 'La fecha de fin debe ser posterior a la fecha de inicio');
  }
  next();
});

eventSchema.index({ status: 1, startDate: 1 });
eventSchema.index({ organizer: 1 });

export const Event = model<IEvent>('Event', eventSchema);
