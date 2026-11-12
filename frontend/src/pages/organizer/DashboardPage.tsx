import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  Col,
  Popconfirm,
  Progress,
  Row,
  Space,
  Statistic,
  Table,
  Tooltip,
} from 'antd';
import {
  CalendarOutlined,
  EditOutlined,
  EyeOutlined,
  PlusOutlined,
  StopOutlined,
  TeamOutlined,
  RiseOutlined,
  ScheduleOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { eventsApi } from '../../api/events';
import { getErrorMessage } from '../../api/client';
import { PageHeader } from '../../components/PageHeader';
import { EventStatusTag, EventTypeTag } from '../../components/EventTags';
import type { NetworkingEvent } from '../../types';
import { formatShortDateTime } from '../../utils/format';
import { effectiveStatus } from '../../utils/eventStatus';
import { feedback } from '../../utils/feedback';

/** Página /organizer/dashboard: resumen de los eventos del organizador. */
export function DashboardPage() {
  const navigate = useNavigate();
  const [events, setEvents] = useState<NetworkingEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    eventsApi
      .mine()
      .then(setEvents)
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  useEffect(load, [load]);

  // Estadísticas calculadas a partir de la lista
  const stats = useMemo(() => {
    const now = new Date();
    const active = events.filter((e) => e.status !== 'cancelled');
    const upcoming = active.filter((e) => e.status === 'published' && new Date(e.endDate) >= now);
    const totalRegistrations = active.reduce((sum, e) => sum + (e.registrationsCount ?? 0), 0);
    const totalCapacity = active.reduce((sum, e) => sum + e.capacity, 0);
    return {
      total: events.length,
      upcoming: upcoming.length,
      totalRegistrations,
      occupancy: totalCapacity ? Math.round((totalRegistrations / totalCapacity) * 100) : 0,
    };
  }, [events]);

  const handleCancel = async (event: NetworkingEvent) => {
    try {
      await eventsApi.cancel(event._id);
      feedback.info(`Se canceló "${event.title}"`);
      load();
    } catch {
      /* error ya notificado */
    }
  };

  return (
    <>
      <PageHeader
        title="Mi panel"
        subtitle="Resumen de tus eventos e inscriptos"
        extra={
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => navigate('/organizer/events/new')}
          >
            Crear evento
          </Button>
        }
      />
      {error && <Alert type="error" showIcon message={error} style={{ marginBottom: 16 }} />}

      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={12} md={6}>
          <Card loading={loading}>
            <Statistic title="Eventos creados" value={stats.total} prefix={<CalendarOutlined />} />
          </Card>
        </Col>
        <Col xs={12} md={6}>
          <Card loading={loading}>
            <Statistic
              title="Próximos publicados"
              value={stats.upcoming}
              prefix={<ScheduleOutlined />}
            />
          </Card>
        </Col>
        <Col xs={12} md={6}>
          <Card loading={loading}>
            <Statistic
              title="Inscriptos totales"
              value={stats.totalRegistrations}
              prefix={<TeamOutlined />}
            />
          </Card>
        </Col>
        <Col xs={12} md={6}>
          <Card loading={loading}>
            <Statistic
              title="Ocupación promedio"
              value={stats.occupancy}
              suffix="%"
              prefix={<RiseOutlined />}
            />
          </Card>
        </Col>
      </Row>

      <Card title="Mis eventos">
        <Table<NetworkingEvent>
          rowKey="_id"
          loading={loading}
          dataSource={events}
          scroll={{ x: 900 }}
          pagination={{ pageSize: 8, hideOnSinglePage: true }}
          locale={{ emptyText: 'Todavía no creaste eventos' }}
          columns={[
            { title: 'Título', dataIndex: 'title', ellipsis: true },
            {
              title: 'Tipo',
              dataIndex: 'type',
              width: 150,
              render: (type) => <EventTypeTag type={type} />,
            },
            {
              title: 'Fecha',
              dataIndex: 'startDate',
              width: 150,
              sorter: (a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime(),
              render: (date: string) => formatShortDateTime(date),
            },
            {
              title: 'Estado',
              key: 'status',
              width: 110,
              render: (_, event) => <EventStatusTag status={effectiveStatus(event)} />,
            },
            {
              title: 'Inscriptos',
              key: 'registrations',
              width: 170,
              render: (_, event) => (
                <Progress
                  percent={Math.round(((event.registrationsCount ?? 0) / event.capacity) * 100)}
                  size="small"
                  format={() => `${event.registrationsCount ?? 0}/${event.capacity}`}
                />
              ),
            },
            {
              title: 'Acciones',
              key: 'actions',
              width: 180,
              render: (_, event) => (
                <Space>
                  <Tooltip title="Ver">
                    <Button
                      size="small"
                      icon={<EyeOutlined />}
                      onClick={() => navigate(`/events/${event._id}`)}
                    />
                  </Tooltip>
                  <Tooltip title="Editar">
                    <Button
                      size="small"
                      icon={<EditOutlined />}
                      disabled={event.status === 'cancelled'}
                      onClick={() => navigate(`/organizer/events/${event._id}/edit`)}
                    />
                  </Tooltip>
                  <Tooltip title="Inscriptos">
                    <Button
                      size="small"
                      icon={<TeamOutlined />}
                      onClick={() => navigate(`/organizer/events/${event._id}/registrations`)}
                    />
                  </Tooltip>
                  {event.status !== 'cancelled' && (
                    <Popconfirm
                      title="¿Cancelar este evento?"
                      description="Los participantes ya no podrán inscribirse."
                      okText="Sí, cancelar"
                      cancelText="No"
                      onConfirm={() => handleCancel(event)}
                    >
                      <Tooltip title="Cancelar evento">
                        <Button size="small" danger icon={<StopOutlined />} />
                      </Tooltip>
                    </Popconfirm>
                  )}
                </Space>
              ),
            },
          ]}
        />
      </Card>
    </>
  );
}
