import { lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { MainLayout } from '../layouts/MainLayout';
import { AuthLayout } from '../layouts/AuthLayout';
import { ProtectedRoute } from './ProtectedRoute';
import { RoleRoute } from './RoleRoute';

/**
 * CARGA DIFERIDA (lazy): el código de cada página se descarga recién cuando se visita,
 * así la aplicación abre más rápido. Mientras se descarga, los layouts muestran <PageLoader />.
 * (Las páginas usan "export function X", por eso adaptamos el import a { default: X }.)
 */
const LoginPage = lazy(() => import('../pages/LoginPage').then((m) => ({ default: m.LoginPage })));
const RegisterPage = lazy(() =>
  import('../pages/RegisterPage').then((m) => ({ default: m.RegisterPage })),
);
const EventsPage = lazy(() =>
  import('../pages/EventsPage').then((m) => ({ default: m.EventsPage })),
);
const EventDetailPage = lazy(() =>
  import('../pages/EventDetailPage').then((m) => ({ default: m.EventDetailPage })),
);
const MyEventsPage = lazy(() =>
  import('../pages/participant/MyEventsPage').then((m) => ({ default: m.MyEventsPage })),
);
const NetworkingPage = lazy(() =>
  import('../pages/participant/NetworkingPage').then((m) => ({ default: m.NetworkingPage })),
);
const ConnectionsPage = lazy(() =>
  import('../pages/participant/ConnectionsPage').then((m) => ({ default: m.ConnectionsPage })),
);
const MessagesPage = lazy(() =>
  import('../pages/participant/MessagesPage').then((m) => ({ default: m.MessagesPage })),
);
const DashboardPage = lazy(() =>
  import('../pages/organizer/DashboardPage').then((m) => ({ default: m.DashboardPage })),
);
const EventFormPage = lazy(() =>
  import('../pages/organizer/EventFormPage').then((m) => ({ default: m.EventFormPage })),
);
const EventRegistrationsPage = lazy(() =>
  import('../pages/organizer/EventRegistrationsPage').then((m) => ({
    default: m.EventRegistrationsPage,
  })),
);
const ProfilePage = lazy(() =>
  import('../pages/ProfilePage').then((m) => ({ default: m.ProfilePage })),
);
const NotFoundPage = lazy(() =>
  import('../pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage })),
);

/**
 * Mapa de rutas de la aplicación.
 *  - Públicas: login, registro, eventos y detalle.
 *  - ProtectedRoute: requiere sesión.
 *  - RoleRoute: requiere un rol (participant u organizer).
 */
export function AppRoutes() {
  return (
    <Routes>
      {/* Login y registro (layout centrado) */}
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>

      {/* Resto de la app (layout con menú) */}
      <Route element={<MainLayout />}>
        <Route index element={<Navigate to="/events" replace />} />
        <Route path="/events" element={<EventsPage />} />
        <Route path="/events/:id" element={<EventDetailPage />} />

        <Route element={<ProtectedRoute />}>
          <Route path="/profile" element={<ProfilePage />} />

          {/* Solo participantes */}
          <Route element={<RoleRoute roles={['participant']} />}>
            <Route path="/my-events" element={<MyEventsPage />} />
            <Route path="/networking" element={<NetworkingPage />} />
            <Route path="/connections" element={<ConnectionsPage />} />
            <Route path="/messages/:connectionId?" element={<MessagesPage />} />
          </Route>

          {/* Solo organizadores */}
          <Route element={<RoleRoute roles={['organizer']} />}>
            <Route path="/organizer/dashboard" element={<DashboardPage />} />
            <Route path="/organizer/events/new" element={<EventFormPage />} />
            <Route path="/organizer/events/:id/edit" element={<EventFormPage />} />
            <Route
              path="/organizer/events/:id/registrations"
              element={<EventRegistrationsPage />}
            />
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
