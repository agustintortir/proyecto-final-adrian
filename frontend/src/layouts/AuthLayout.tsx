import { Suspense } from 'react';
import { Card, Flex, Typography } from 'antd';
import { Link, Outlet } from 'react-router-dom';
import { APP_NAME } from '../config/env';
import { useTheme } from '../context/ThemeContext';
import { PageLoader } from '../components/PageLoader';
import { ThemeToggle } from '../components/ThemeToggle';

/** Layout simple y centrado para Login y Registro. */
export function AuthLayout() {
  const { isDark } = useTheme();

  return (
    <Flex
      align="center"
      justify="center"
      style={{
        minHeight: '100vh',
        padding: 16,
        background: isDark
          ? 'linear-gradient(135deg, #0b1020 0%, #1a2550 100%)'
          : 'linear-gradient(135deg, #f0f5ff 0%, #d6e4ff 100%)',
      }}
    >
      <ThemeToggle variant="floating" />
      <Card style={{ width: '100%', maxWidth: 520 }}>
        <Link to="/events">
          <Flex align="center" justify="center" gap={8} style={{ marginBottom: 16 }}>
            <img src="/favicon.svg" alt="" width={36} height={36} />
            <Typography.Title level={3} style={{ margin: 0 }}>
              {APP_NAME}
            </Typography.Title>
          </Flex>
        </Link>
        <Suspense fallback={<PageLoader />}>
          <Outlet />
        </Suspense>
      </Card>
    </Flex>
  );
}
