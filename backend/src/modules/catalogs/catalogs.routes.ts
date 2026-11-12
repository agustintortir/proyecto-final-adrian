import { Router } from 'express';
import {
  EVENT_STATUS_LABELS,
  EVENT_TYPE_LABELS,
  EVENT_TYPES,
  INDUSTRIES,
  INTERESTS,
} from '../../constants/catalogs';

const router = Router();

/**
 * GET /api/catalogs -> listas fijas para los selects del frontend.
 * Es tan simple (solo devuelve constantes) que no necesita controller ni service.
 */
router.get('/catalogs', (_req, res) => {
  res.json({
    industries: INDUSTRIES,
    interests: INTERESTS,
    eventTypes: EVENT_TYPES.map((value) => ({ value, label: EVENT_TYPE_LABELS[value] })),
    eventStatuses: Object.entries(EVENT_STATUS_LABELS).map(([value, label]) => ({ value, label })),
  });
});

export default router;
