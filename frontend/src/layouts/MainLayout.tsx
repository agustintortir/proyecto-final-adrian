import { Suspense } from 'react';
import { Badge, Button, Dropdown, Flex, Grid, Layout, Menu, Space, Typography } from 'antd';
import type { MenuProps } from 'antd';
import {
  CalendarOutlined,
  DashboardOutlined,
  LogoutOutlined,
  MessageOutlined,
  PlusCircleOutlined,
  ScheduleOutlined,
  TeamOutlined,
  UserOutlined,
  UsergroupAddOutlined,
} from '@ant-design/icons';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useUnreadMessages } from '../context/UnreadMessagesContext';
import { UserAvatar } from '../components/UserAvatar';
import { PageLoader } from '../components/PageLoader';
import { ThemeToggle } from '../components/ThemeToggle';
import { APP_NAME } from '../config/env';
import { ROLE_LABELS } from '../utils/constants';

const { Header, Content, Footer } = Layout;

/**
 * Estructura común de todas las páginas internas:
 * encabezado con logo, menú SEGÚN EL ROL, badge de mensajes y menú del usuario.
 * <Outlet /> es donde React Router dibuja la página actual.
 */
export function MainLayout() {
  const { user, logout } = useAuth();
  const { unreadCount } = useUnreadMessages();
  const navigate = useNavigate();
  const location = useLocation();
  const screens = Grid.useBreakpoint();

  // Ítems del menú según el rol
  const menuItems: MenuProps['items'] = [
    { key: '/events', icon: <CalendarOutlined />, label: <Link to="/events">Eventos</Link> },
  ];
  if (user?.role === 'participant') {
    menuItems.push(
      {
        key: '/my-events',
        icon: <ScheduleOutlined />,
        label: <Link to="/my-events">Mis eventos</Link>,
      },
      {
        key: '/networking',
        icon: <UsergroupAddOutlined />,
        label: <Link to="/networking">Networking</Link>,
      },
      {
        key: '/connections',
        icon: <TeamOutlined />,
        label: <Link to="/connections">Contactos</Link>,
      },
      {
        key: '/messages',
        icon: <MessageOutlined />,
        label: (
          <Link to="/messages">
            Mensajes <Badge count={unreadCount} size="small" offset={[4, -2]} />
          </Link>
        ),
      },
    );
  }
  if (user?.role === 'organizer') {
    menuItems.unshift({
      key: '/organizer/dashboard',
      icon: <DashboardOutlined />,
      label: <Link to="/organizer/dashboard">Mi panel</Link>,
    });
    menuItems.push({
      key: '/organizer/events/new',
      icon: <PlusCircleOutlined />,
      label: <Link to="/organizer/events/new">Crear evento</Link>,
    });
  }

  // Marca como seleccionado el ítem cuya ruta coincide con el inicio de la URL actual
  const selectedKey =
    menuItems
      .map((item) => String(item?.key))
      .filter((key) => location.pathname.startsWith(key))
      .sort((a, b) => b.length - a.length)[0] ?? '';

  const userMenu: MenuProps['items'] = [
    {
      key: 'profile',
      icon: <UserOutlined />,
      label: 'Mi perfil',
      onClick: () => navigate('/profile'),
    },
    { type: 'divider' },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: 'Cerrar sesión',
      danger: true,
      onClick: () => {
        logout();
        navigate('/login');
      },
    },
  ];

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Header
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 16,
          paddingInline: screens.md ? 32 : 12,
        }}
      >
        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
          <img src="/favicon.svg" alt="" width={32} height={32} />
          {screens.sm && (
            <Typography.Text strong style={{ color: '#fff', fontSize: 18 }}>
              {APP_NAME}
            </Typography.Text>
          )}
        </Link>

        <Menu
          theme="dark"
          mode="horizontal"
          selectedKeys={[selectedKey]}
          items={menuItems}
          style={{ flex: 1, minWidth: 0 }}
        />

        <ThemeToggle />

        {user ? (
          <Dropdown menu={{ items: userMenu }} placement="bottomRight" trigger={['click']}>
            <Space style={{ cursor: 'pointer', color: '#fff', flexShrink: 0 }}>
              <Badge count={user.role === 'participant' ? unreadCount : 0} size="small">
                <UserAvatar name={user.name} avatarUrl={user.avatarUrl} />
              </Badge>
              {screens.lg && (
                <Flex vertical style={{ lineHeight: 1.2 }}>
                  <span>{user.name}</span>
                  <small style={{ opacity: 0.7 }}>{ROLE_LABELS[user.role]}</small>
                </Flex>
              )}
            </Space>
          </Dropdown>
        ) : (
          <Space style={{ flexShrink: 0 }}>
            <Button onClick={() => navigate('/login')}>Ingresar</Button>
            {screens.sm && (
              <Button type="primary" onClick={() => navigate('/register')}>
                Registrarse
              </Button>
            )}
          </Space>
        )}
      </Header>

      <Content style={{ padding: screens.md ? '32px' : '16px 12px' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          {/* Suspense: muestra un "cargando" mientras se descarga el código de la página */}
          <Suspense fallback={<PageLoader />}>
            <Outlet />
          </Suspense>
        </div>
      </Content>

      <Footer style={{ textAlign: 'center' }}>
        {APP_NAME} · Plataforma de Eventos de Networking Empresarial · Programación III
      </Footer>
    </Layout>
  );
}
