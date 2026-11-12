import { useCallback, useEffect, useState, type ReactNode } from 'react';
import {
  Alert,
  Badge,
  Button,
  Card,
  Empty,
  List,
  Skeleton,
  Space,
  Tabs,
  Tag,
  Typography,
} from 'antd';
import {
  CheckOutlined,
  CloseOutlined,
  LinkedinOutlined,
  MailOutlined,
  MessageOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { connectionsApi } from '../../api/networking';
import { getErrorMessage } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { PageHeader } from '../../components/PageHeader';
import { UserAvatar } from '../../components/UserAvatar';
import type { Connection, User } from '../../types';
import { fromNow } from '../../utils/format';
import { feedback } from '../../utils/feedback';

/** Página /connections: solicitudes recibidas, enviadas y lista de contactos. */
export function ConnectionsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [connections, setConnections] = useState<Connection[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [respondingId, setRespondingId] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    connectionsApi
      .list({ direction: 'all' })
      .then(setConnections)
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  useEffect(load, [load]);

  if (!user) return null;

  /** Devuelve "la otra persona" de la conexión (no yo). */
  const otherUser = (connection: Connection): User =>
    connection.requester._id === user._id ? connection.recipient : connection.requester;

  const received = connections.filter(
    (c) => c.status === 'pending' && c.recipient._id === user._id,
  );
  const sent = connections.filter((c) => c.status === 'pending' && c.requester._id === user._id);
  const contacts = connections.filter((c) => c.status === 'accepted');

  const respond = async (connection: Connection, status: 'accepted' | 'rejected') => {
    setRespondingId(connection._id);
    try {
      await connectionsApi.respond(connection._id, status);
      feedback.success(status === 'accepted' ? '¡Ahora están conectados!' : 'Solicitud rechazada');
      load();
    } catch {
      /* error ya notificado */
    } finally {
      setRespondingId(null);
    }
  };

  const renderPerson = (connection: Connection, extra?: ReactNode) => {
    const person = otherUser(connection);
    return (
      <List.Item.Meta
        avatar={<UserAvatar name={person.name} avatarUrl={person.avatarUrl} size={48} />}
        title={person.name}
        description={
          <Space direction="vertical" size={2}>
            <span>{[person.position, person.company].filter(Boolean).join(' · ')}</span>
            {person.industry && <Tag color="geekblue">{person.industry}</Tag>}
            {connection.message && <Typography.Text italic>“{connection.message}”</Typography.Text>}
            {connection.event && (
              <Typography.Text type="secondary">Evento: {connection.event.title}</Typography.Text>
            )}
            {extra}
          </Space>
        }
      />
    );
  };

  const list = (
    items: Connection[],
    emptyText: string,
    renderActions: (c: Connection) => ReactNode[],
    extra?: (c: Connection) => ReactNode,
  ) => (
    <List
      dataSource={items}
      locale={{ emptyText: <Empty description={emptyText} /> }}
      renderItem={(connection) => (
        <Card style={{ marginBottom: 12 }}>
          <List.Item style={{ padding: 0 }} actions={renderActions(connection)}>
            {renderPerson(connection, extra?.(connection))}
          </List.Item>
        </Card>
      )}
    />
  );

  if (loading && connections.length === 0) return <Skeleton active paragraph={{ rows: 6 }} />;

  return (
    <>
      <PageHeader
        title="Contactos"
        subtitle="Gestioná tus solicitudes de conexión"
        extra={<Button onClick={() => navigate('/networking')}>Buscar personas</Button>}
      />
      {error && <Alert type="error" showIcon message={error} style={{ marginBottom: 16 }} />}
      <Tabs
        items={[
          {
            key: 'received',
            label: (
              <Badge count={received.length} size="small" offset={[10, 0]}>
                Recibidas
              </Badge>
            ),
            children: list(
              received,
              'No tenés solicitudes pendientes',
              (connection) => [
                <Button
                  key="accept"
                  type="primary"
                  icon={<CheckOutlined />}
                  loading={respondingId === connection._id}
                  onClick={() => respond(connection, 'accepted')}
                >
                  Aceptar
                </Button>,
                <Button
                  key="reject"
                  icon={<CloseOutlined />}
                  onClick={() => respond(connection, 'rejected')}
                >
                  Rechazar
                </Button>,
              ],
              (connection) => (
                <Typography.Text type="secondary">
                  Recibida {fromNow(connection.createdAt)}
                </Typography.Text>
              ),
            ),
          },
          {
            key: 'sent',
            label: `Enviadas (${sent.length})`,
            children: list(sent, 'No enviaste solicitudes pendientes', () => [
              <Tag key="pending">Esperando respuesta</Tag>,
            ]),
          },
          {
            key: 'contacts',
            label: `Mis contactos (${contacts.length})`,
            children: list(
              contacts,
              'Todavía no tenés contactos',
              (connection) => [
                <Badge key="msg" count={connection.unreadCount ?? 0} size="small">
                  <Button
                    icon={<MessageOutlined />}
                    onClick={() => navigate(`/messages/${connection._id}`)}
                  >
                    Mensajes
                  </Button>
                </Badge>,
              ],
              (connection) => {
                const person = otherUser(connection);
                return (
                  <Space wrap>
                    {person.email && (
                      <Typography.Link href={`mailto:${person.email}`}>
                        <MailOutlined /> {person.email}
                      </Typography.Link>
                    )}
                    {person.linkedinUrl && (
                      <Typography.Link href={person.linkedinUrl} target="_blank" rel="noreferrer">
                        <LinkedinOutlined /> LinkedIn
                      </Typography.Link>
                    )}
                  </Space>
                );
              },
            ),
          },
        ]}
      />
    </>
  );
}
