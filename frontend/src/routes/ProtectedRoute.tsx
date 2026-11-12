import { Flex, Spin } from 'antd';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * Protege rutas que requieren LOGIN.
 * Si no hay sesión, redirige a /login recordando a dónde quería ir (state.from).
 */
export function ProtectedRoute() {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <Flex justify="center" style={{ padding: 80 }}>
        <Spin size="large" tip="Verificando sesión...">
          <div style={{ width: 120, height: 60 }} />
        </Spin>
      </Flex>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }

  return <Outlet />;
}
