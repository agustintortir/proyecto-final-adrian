import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Badge,
  Button,
  Card,
  Col,
  Empty,
  Flex,
  Grid,
  Input,
  List,
  Row,
  Skeleton,
  Typography,
  theme,
} from 'antd';
import { ArrowLeftOutlined, SendOutlined } from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';
import { connectionsApi, messagesApi } from '../../api/networking';
import { useAuth } from '../../context/AuthContext';
import { useUnreadMessages } from '../../context/UnreadMessagesContext';
import { PageHeader } from '../../components/PageHeader';
import { UserAvatar } from '../../components/UserAvatar';
import type { Connection, Message } from '../../types';
import { formatShortDateTime } from '../../utils/format';

/** Cada cuánto se consultan mensajes nuevos (polling simple, sin websockets). */
const POLL_INTERVAL_MS = 10000;

/** Página /messages/:connectionId? : lista de conversaciones + chat. */
export function MessagesPage() {
  const { connectionId } = useParams();
  const { user } = useAuth();
  const { refresh: refreshUnread } = useUnreadMessages();
  const navigate = useNavigate();
  const screens = Grid.useBreakpoint();
  // Colores del tema actual (claro u oscuro) para los fondos del chat
  const { token } = theme.useToken();

  const [conversations, setConversations] = useState<Connection[]>([]);
  const [loadingConversations, setLoadingConversations] = useState(true);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Conversaciones = conexiones aceptadas
  const loadConversations = useCallback(() => {
    connectionsApi
      .list({ status: 'accepted' })
      .then(setConversations)
      .catch(() => undefined)
      .finally(() => setLoadingConversations(false));
  }, []);

  const loadMessages = useCallback(
    (showSpinner: boolean) => {
      if (!connectionId) return;
      if (showSpinner) setLoadingMessages(true);
      messagesApi
        .list(connectionId)
        .then((data) => {
          setMessages(data);
          refreshUnread(); // al abrir el chat se marcan como leídos
        })
        .catch(() => undefined)
        .finally(() => setLoadingMessages(false));
    },
    [connectionId, refreshUnread],
  );

  useEffect(loadConversations, [loadConversations]);

  // Al cambiar de conversación: cargar mensajes y empezar el polling cada 10 s
  useEffect(() => {
    setMessages([]);
    loadMessages(true);
    const timer = window.setInterval(() => {
      loadMessages(false);
      loadConversations();
    }, POLL_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [loadMessages, loadConversations]);

  // Scroll automático al último mensaje
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  if (!user) return null;

  const other = (connection: Connection) =>
    connection.requester._id === user._id ? connection.recipient : connection.requester;
  const current = conversations.find((connection) => connection._id === connectionId);

  const handleSend = async () => {
    const content = draft.trim();
    if (!content || !connectionId) return;
    setSending(true);
    try {
      const message = await messagesApi.send(connectionId, content);
      setMessages((prev) => [...prev, message]);
      setDraft('');
    } catch {
      /* error ya notificado */
    } finally {
      setSending(false);
    }
  };

  const conversationList = (
    <Card title="Conversaciones" styles={{ body: { padding: 0 } }}>
      {loadingConversations ? (
        <Skeleton active style={{ padding: 16 }} />
      ) : (
        <List
          dataSource={conversations}
          locale={{
            emptyText: (
              <Empty description="Todavía no tenés contactos aceptados" style={{ padding: 16 }} />
            ),
          }}
          renderItem={(connection) => {
            const person = other(connection);
            return (
              <List.Item
                onClick={() => navigate(`/messages/${connection._id}`)}
                style={{
                  cursor: 'pointer',
                  padding: '12px 16px',
                  background: connection._id === connectionId ? token.colorPrimaryBg : undefined,
                }}
              >
                <List.Item.Meta
                  avatar={<UserAvatar name={person.name} avatarUrl={person.avatarUrl} />}
                  title={person.name}
                  description={person.company}
                />
                <Badge
                  count={connection._id === connectionId ? 0 : (connection.unreadCount ?? 0)}
                />
              </List.Item>
            );
          }}
        />
      )}
    </Card>
  );

  const chat = !connectionId ? (
    <Card>
      <Empty description="Elegí una conversación para empezar a chatear" />
    </Card>
  ) : (
    <Card
      title={
        <Flex align="center" gap={8}>
          {!screens.md && (
            <Button
              type="text"
              icon={<ArrowLeftOutlined />}
              onClick={() => navigate('/messages')}
            />
          )}
          {current ? (
            <>
              <UserAvatar
                name={other(current).name}
                avatarUrl={other(current).avatarUrl}
                size="small"
              />
              {other(current).name}
            </>
          ) : (
            'Conversación'
          )}
        </Flex>
      }
      styles={{ body: { padding: 0 } }}
    >
      <div
        style={{
          height: 420,
          overflowY: 'auto',
          padding: 16,
          background: token.colorFillQuaternary,
        }}
      >
        {loadingMessages ? (
          <Skeleton active />
        ) : messages.length === 0 ? (
          <Empty description="No hay mensajes todavía. ¡Saludá!" />
        ) : (
          messages.map((message) => {
            const mine = message.sender === user._id;
            return (
              <Flex
                key={message._id}
                vertical
                align={mine ? 'flex-end' : 'flex-start'}
                style={{ marginBottom: 10 }}
              >
                <div className={`chat-bubble ${mine ? 'mine' : 'theirs'}`}>{message.content}</div>
                <Typography.Text type="secondary" style={{ fontSize: 11 }}>
                  {formatShortDateTime(message.createdAt)}
                  {mine && message.readAt ? ' · Leído' : ''}
                </Typography.Text>
              </Flex>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>
      <Flex gap={8} style={{ padding: 12, borderTop: `1px solid ${token.colorBorderSecondary}` }}>
        <Input.TextArea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Escribí un mensaje... (Enter para enviar, Shift+Enter para salto de línea)"
          autoSize={{ minRows: 1, maxRows: 4 }}
          maxLength={2000}
          onPressEnter={(e) => {
            if (!e.shiftKey) {
              e.preventDefault();
              void handleSend();
            }
          }}
        />
        <Button
          type="primary"
          icon={<SendOutlined />}
          loading={sending}
          onClick={handleSend}
          disabled={!draft.trim()}
        >
          Enviar
        </Button>
      </Flex>
    </Card>
  );

  return (
    <>
      <PageHeader
        title="Mensajes"
        subtitle="Chateá con tus contactos (se actualiza cada 10 segundos)"
      />
      {screens.md ? (
        <Row gutter={16}>
          <Col md={8}>{conversationList}</Col>
          <Col md={16}>{chat}</Col>
        </Row>
      ) : connectionId ? (
        chat
      ) : (
        conversationList
      )}
    </>
  );
}
