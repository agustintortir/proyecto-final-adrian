import { Card, Flex, Typography } from 'antd';
import { Link, Outlet } from 'react-router-dom';
import { APP_NAME } from '../config/env';

/** Layout simple y centrado para Login y Registro. */
export function AuthLayout() {
  return (
    <Flex
      align="center"
      justify="center"
      style={{
        minHeight: '100vh',
        padding: 16,
        background: 'linear-gradient(135deg, #f0f5ff 0%, #d6e4ff 100%)',
      }}
    >
      <Card style={{ width: '100%', maxWidth: 520 }}>
        <Link to="/events">
          <Flex align="center" justify="center" gap={8} style={{ marginBottom: 16 }}>
            <img src="/favicon.svg" alt="" width={36} height={36} />
            <Typography.Title level={3} style={{ margin: 0 }}>
              {APP_NAME}
            </Typography.Title>
          </Flex>
        </Link>
        <Outlet />
      </Card>
    </Flex>
  );
}
