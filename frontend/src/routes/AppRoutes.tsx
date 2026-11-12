import { Navigate, Route, Routes } from 'react-router-dom';
import { MainLayout } from '../layouts/MainLayout';
import { AuthLayout } from '../layouts/AuthLayout';
import { ProtectedRoute } from './ProtectedRoute';
import { RoleRoute } from './RoleRoute';
import { LoginPage } from '../pages/LoginPage';
import { RegisterPage } from '../pages/RegisterPage';
import { EventsPage } from '../pages/EventsPage';
import { EventDetailPage } from '../pages/EventDetailPage';
import { MyEventsPage } from '../pages/participant/MyEventsPage';
import { NetworkingPage } from '../pages/participant/NetworkingPage';
import { ConnectionsPage } from '../pages/participant/ConnectionsPage';
import { MessagesPage } from '../pages/participant/MessagesPage';
import { DashboardPage } from '../pages/organizer/DashboardPage';
import { EventFormPage } from '../pages/organizer/EventFormPage';
import { EventRegistrationsPage } from '../pages/organizer/EventRegistrationsPage';
import { ProfilePage } from '../pages/ProfilePage';
import { NotFoundPage } from '../pages/NotFoundPage';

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
