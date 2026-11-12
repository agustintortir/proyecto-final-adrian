import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  Col,
  Descriptions,
  Popconfirm,
  Progress,
  Result,
  Row,
  Skeleton,
  Space,
  Tag,
  Typography,
} from 'antd';
import { EditOutlined, TeamOutlined, UsergroupAddOutlined } from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';
import { eventsApi } from '../api/events';
import { registrationsApi } from '../api/registrations';
import { ApiError, getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { AgendaTimeline } from '../components/AgendaTimeline';
import { EventCover } from '../components/EventCover';
import { EventStatusTag, EventTypeTag } from '../components/EventTags';
import { UserAvatar } from '../components/UserAvatar';
import type { EventDetail } from '../types';
import { formatEventRange } from '../utils/format';
import { effectiveStatus } from '../utils/eventStatus';
import { feedback } from '../utils/feedback';

/** Página /events/:id: detalle, agenda, cupos e inscripción. */
export function EventDetailPage() {
  const { id = '' } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [event, setEvent] = useState<EventDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<{ status: number; message: string } | null>(null);
  const [acting, setActing] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    eventsApi
      .getById(id)
      .then((data) => {
        setEvent(data);
        setError(null);
      })
      .catch((err) =>
        setError({
          status: err instanceof ApiError ? err.status : 0,
          message: getErrorMessage(err),
        }),
      )
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(load, [load]);

  if (loading && !event) return <Skeleton active paragraph={{ rows: 10 }} />;
  if (error?.status === 404 || error?.status === 400) {
    return (
      <Result
        status="404"
        title="Evento no encontrado"
        subTitle={error.message}
        extra={<Button onClick={() => navigate('/events')}>Ver eventos</Button>}
      />
    );
  }
  if (error || !event)
    return (
      <Alert type="error" showIcon message={error?.message ?? 'No se pudo cargar el evento'} />
    );

  const isPast = new Date(event.endDate) < new Date();
  const isFull = event.availableSpots <= 0;
  const percent = Math.round((event.registrationsCount / event.capacity) * 100);
  const canRegister = event.status === 'published' && !isPast;

  const handleRegister = async () => {
    setActing(true);
    try {
      await registrationsApi.register(event._id);
      feedback.success('¡Te inscribiste al evento!');
      load();
    } catch {
      /* el interceptor muestra el error (cupo lleno, ya inscripto, etc.) */
    } finally {
      setActing(false);
    }
  };

  const handleCancel = async () => {
    setActing(true);
    try {
      await registrationsApi.cancel(event._id);
      feedback.info('Cancelaste tu inscripción');
      load();
    } catch {
      /* error ya notificado */
    } finally {
      setActing(false);
    }
  };

  /** Botón de acción según quién mira el evento. */
  const renderAction = () => {
    if (!user) {
      return (
        <Button
          type="primary"
          size="large"
          block
          onClick={() => navigate('/login', { state: { from: `/events/${event._id}` } })}
        >
          Ingresá para inscribirte
        </Button>
      );
    }
    if (event.isOwner) {
      return (
        <Space direction="vertical" style={{ width: '100%' }}>
          <Button
            icon={<EditOutlined />}
            block
            onClick={() => navigate(`/organizer/events/${event._id}/edit`)}
          >
            Editar evento y agenda
          </Button>
          <Button
            icon={<TeamOutlined />}
            block
            onClick={() => navigate(`/organizer/events/${event._id}/registrations`)}
          >
            Ver inscriptos
          </Button>
        </Space>
      );
    }
    if (user.role === 'organizer') {
      return <Alert type="info" showIcon message="Las inscripciones son para participantes." />;
    }
    if (event.isRegistered) {
      return (
        <Space direction="vertical" style={{ width: '100%' }}>
          <Alert type="success" showIcon message="Estás inscripto en este evento" />
          <Button
            icon={<UsergroupAddOutlined />}
            block
            onClick={() => navigate(`/networking?eventId=${event._id}`)}
          >
            Ver con quién conectar en este evento
          </Button>
          {canRegister && (
            <Popconfirm
              title="¿Cancelar tu inscripción?"
              okText="Sí, cancelar"
              cancelText="No"
              onConfirm={handleCancel}
            >
              <Button danger block loading={acting}>
                Cancelar inscripción
              </Button>
            </Popconfirm>
          )}
        </Space>
      );
    }
    if (!canRegister) {
      return (
        <Alert
          type="warning"
          showIcon
          message={event.status === 'cancelled' ? 'Evento cancelado' : 'El evento ya finalizó'}
        />
      );
    }
    return (
      <Button
        type="primary"
        size="large"
        block
        disabled={isFull}
        loading={acting}
        onClick={handleRegister}
      >
        {isFull ? 'Sin cupos disponibles' : 'Inscribirme'}
      </Button>
    );
  };

  return (
    <>
      <Card styles={{ body: { padding: 0 } }} style={{ overflow: 'hidden', marginBottom: 24 }}>
        <EventCover
          type={event.type}
          coverImageUrl={event.coverImageUrl}
          title={event.title}
          height={260}
        />
      </Card>

      <Row gutter={[24, 24]}>
        <Col xs={24} lg={16}>
          <Space size={4} wrap style={{ marginBottom: 8 }}>
            <EventTypeTag type={event.type} />
            <EventStatusTag status={effectiveStatus(event)} />
            {event.isOnline && <Tag color="cyan">Online</Tag>}
          </Space>
          <Typography.Title level={2} style={{ marginTop: 0 }}>
            {event.title}
          </Typography.Title>
          <Typography.Paragraph style={{ fontSize: 16, whiteSpace: 'pre-line' }}>
            {event.description}
          </Typography.Paragraph>
          <Space size={[4, 4]} wrap style={{ marginBottom: 24 }}>
            {event.tags.map((tag) => (
              <Tag key={tag}>#{tag}</Tag>
            ))}
          </Space>

          <Card title="Agenda">
            <AgendaTimeline items={event.agenda} />
          </Card>
        </Col>

        <Col xs={24} lg={8}>
          <Card style={{ marginBottom: 16 }}>
            <Descriptions column={1} size="small" layout="vertical">
              <Descriptions.Item label="Fecha y hora">
                {formatEventRange(event.startDate, event.endDate)}
              </Descriptions.Item>
              <Descriptions.Item label={event.isOnline ? 'Modalidad' : 'Lugar'}>
                {event.location}
              </Descriptions.Item>
              <Descriptions.Item label="Organiza">
                <Space>
                  <UserAvatar
                    name={event.organizer.name}
                    avatarUrl={event.organizer.avatarUrl}
                    size="small"
                  />
                  <span>
                    {event.organizer.name}
                    {event.organizer.company && (
                      <Typography.Text type="secondary">
                        {' '}
                        · {event.organizer.company}
                      </Typography.Text>
                    )}
                  </span>
                </Space>
              </Descriptions.Item>
              <Descriptions.Item label="Cupos">
                <div style={{ width: '100%' }}>
                  <Progress
                    percent={percent}
                    status={isFull ? 'exception' : 'active'}
                    showInfo={false}
                  />
                  <Typography.Text>
                    {event.registrationsCount} inscriptos · <strong>{event.availableSpots}</strong>{' '}
                    lugares disponibles de {event.capacity}
                  </Typography.Text>
                </div>
              </Descriptions.Item>
            </Descriptions>
          </Card>
          {renderAction()}
        </Col>
      </Row>
    </>
  );
}
