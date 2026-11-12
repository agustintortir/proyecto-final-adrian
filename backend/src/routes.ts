import { Router } from 'express';
import healthRoutes from './modules/health/health.routes';
import catalogsRoutes from './modules/catalogs/catalogs.routes';
import authRoutes from './modules/auth/auth.routes';
import usersRoutes from './modules/users/users.routes';
import eventsRoutes from './modules/events/events.routes';
import agendaRoutes from './modules/agenda/agenda.routes';
import registrationsRoutes from './modules/registrations/registrations.routes';
import networkingRoutes from './modules/networking/networking.routes';
import connectionsRoutes from './modules/connections/connections.routes';
import messagesRoutes from './modules/messages/messages.routes';
import logsRoutes from './modules/logs/logs.routes';

/**
 * Router principal: se monta en /api (ver app.ts).
 * Cada módulo declara sus rutas COMPLETAS (ej: '/events/:id/agenda') para que sea fácil
 * encontrar dónde está cada endpoint buscando el texto de la URL.
 * Los middlewares (authenticate, requireRole) se aplican ruta por ruta, nunca a todo el router.
 */
export const apiRouter = Router();

apiRouter.use(healthRoutes);
apiRouter.use(catalogsRoutes);
apiRouter.use(authRoutes);
apiRouter.use(usersRoutes);
apiRouter.use(eventsRoutes);
apiRouter.use(agendaRoutes);
apiRouter.use(registrationsRoutes);
apiRouter.use(networkingRoutes);
apiRouter.use(connectionsRoutes);
apiRouter.use(messagesRoutes);
apiRouter.use(logsRoutes);
