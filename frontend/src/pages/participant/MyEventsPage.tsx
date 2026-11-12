import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  Empty,
  List,
  Popconfirm,
  Skeleton,
  Space,
  Tabs,
  Typography,
} from 'antd';
import { Link, useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import { registrationsApi } from '../../api/registrations';
import { getErrorMessage } from '../../api/client';
import { AgendaTimeline } from '../../components/AgendaTimeline';
import { EventStatusTag, EventTypeTag } from '../../components/EventTags';
import { PageHeader } from '../../components/PageHeader';
import type { MyRegistrations } from '../../types';
import { formatEventRange } from '../../utils/format';
import { feedback } from '../../utils/feedback';

/** Página /my-events: mis inscripciones + agenda consolidada de las próximas charlas. */
export function MyEventsPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<MyRegistrations | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    registrationsApi
      .mine()
      .then(setData)
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  useEffect(load, [load]);

  // Agenda: solo las sesiones que todavía no terminaron, agrupadas por día
  const agendaByDay = useMemo(() => {
    const upcoming = (data?.agenda ?? []).filter((item) => new Date(item.endTime) >= new Date());
    const groups = new Map<string, typeof upcoming>();
    for (const item of upcoming) {
      const day = dayjs(item.startTime).format('dddd D [de] MMMM');
      groups.set(day, [...(groups.get(day) ?? []), item]);
    }
    return [...groups.entries()];
  }, [data]);

  const handleCancel = async (eventId: string) => {
    try {
      await registrationsApi.cancel(eventId);
      feedback.info('Inscripción cancelada');
      load();
    } catch {
      /* error ya notificado */
    }
  };

  if (loading && !data) return <Skeleton active paragraph={{ rows: 8 }} />;
  if (error) return <Alert type="error" showIcon message={error} />;

  const registrations = data?.registrations ?? [];

  return (
    <>
      <PageHeader
        title="Mis eventos"
        subtitle="Tus inscripciones y tu agenda personal"
        extra={<Button onClick={() => navigate('/events')}>Explorar eventos</Button>}
      />
      <Tabs
        items={[
          {
            key: 'agenda',
            label: 'Mi agenda',
            children:
              agendaByDay.length === 0 ? (
                <Empty description="No tenés charlas próximas. ¡Inscribite a un evento!" />
              ) : (
                agendaByDay.map(([day, items]) => (
                  <Card
                    key={day}
                    title={day.charAt(0).toUpperCase() + day.slice(1)}
                    style={{ marginBottom: 16 }}
                  >
                    <AgendaTimeline items={items} showEventTitle />
                  </Card>
                ))
              ),
          },
          {
            key: 'registrations',
            label: `Inscripciones (${registrations.length})`,
            children: (
              <List
                itemLayout="vertical"
                dataSource={registrations}
                locale={{
                  emptyText: <Empty description="Todavía no te inscribiste a ningún evento" />,
                }}
                renderItem={({ event }) => {
                  const isPast = new Date(event.endDate) < new Date();
                  return (
                    <Card style={{ marginBottom: 12 }}>
                      <List.Item
                        style={{ padding: 0 }}
                        actions={[
                          <Link key="detail" to={`/events/${event._id}`}>
                            Ver detalle
                          </Link>,
                          <Link key="networking" to={`/networking?eventId=${event._id}`}>
                            Con quién conectar
                          </Link>,
                          !isPast && event.status === 'published' && (
                            <Popconfirm
                              key="cancel"
                              title="¿Cancelar tu inscripción?"
                              okText="Sí"
                              cancelText="No"
                              onConfirm={() => handleCancel(event._id)}
                            >
                              <Typography.Link type="danger">Cancelar inscripción</Typography.Link>
                            </Popconfirm>
                          ),
                        ].filter(Boolean)}
                      >
                        <Space size={4} wrap>
                          <EventTypeTag type={event.type} />
                          <EventStatusTag
                            status={
                              isPast && event.status === 'published' ? 'finished' : event.status
                            }
                          />
                        </Space>
                        <Typography.Title level={5} style={{ margin: '8px 0 4px' }}>
                          {event.title}
                        </Typography.Title>
                        <Typography.Text type="secondary">
                          {formatEventRange(event.startDate, event.endDate)} · {event.location}
                        </Typography.Text>
                      </List.Item>
                    </Card>
                  );
                }}
              />
            ),
          },
        ]}
      />
    </>
  );
}
