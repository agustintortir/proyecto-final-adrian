import { Tag } from 'antd';
import type { EventStatus, EventType } from '../types';
import {
  EVENT_STATUS_COLORS,
  EVENT_STATUS_LABELS,
  EVENT_TYPE_COLORS,
  EVENT_TYPE_LABELS,
} from '../utils/constants';

/** Etiqueta de color con el tipo de evento (Charla / Feria / Ronda de negocios). */
export function EventTypeTag({ type }: { type: EventType }) {
  return <Tag color={EVENT_TYPE_COLORS[type]}>{EVENT_TYPE_LABELS[type]}</Tag>;
}

/** Etiqueta de color con el estado del evento. */
export function EventStatusTag({ status }: { status: EventStatus }) {
  return <Tag color={EVENT_STATUS_COLORS[status]}>{EVENT_STATUS_LABELS[status]}</Tag>;
}
