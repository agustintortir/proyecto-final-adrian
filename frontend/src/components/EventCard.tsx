import { Card, Progress, Space, Typography } from 'antd';
import { ClockCircleOutlined, EnvironmentOutlined, GlobalOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import type { NetworkingEvent } from '../types';
import { formatDateTime } from '../utils/format';
import { effectiveStatus } from '../utils/eventStatus';
import { EventCover } from './EventCover';
import { EventStatusTag, EventTypeTag } from './EventTags';

/** Tarjeta de evento para el listado (click -> detalle). */
export function EventCard({ event }: { event: NetworkingEvent }) {
  const navigate = useNavigate();
  const registered = event.registrationsCount ?? 0;
  const percent = Math.round((registered / event.capacity) * 100);

  return (
    <Card
      hoverable
      onClick={() => navigate(`/events/${event._id}`)}
      cover={
        <EventCover type={event.type} coverImageUrl={event.coverImageUrl} title={event.title} />
      }
      style={{ height: '100%' }}
    >
      <Space size={4} wrap style={{ marginBottom: 8 }}>
        <EventTypeTag type={event.type} />
        {effectiveStatus(event) !== 'published' && (
          <EventStatusTag status={effectiveStatus(event)} />
        )}
      </Space>
      <Typography.Title level={5} ellipsis={{ rows: 2 }} style={{ marginTop: 0 }}>
        {event.title}
      </Typography.Title>
      <Space direction="vertical" size={2} style={{ width: '100%' }}>
        <Typography.Text type="secondary">
          <ClockCircleOutlined /> {formatDateTime(event.startDate)}
        </Typography.Text>
        <Typography.Text type="secondary" ellipsis>
          {event.isOnline ? <GlobalOutlined /> : <EnvironmentOutlined />} {event.location}
        </Typography.Text>
        <Progress
          percent={percent}
          size="small"
          status={percent >= 100 ? 'exception' : 'normal'}
          format={() => `${registered}/${event.capacity}`}
        />
      </Space>
    </Card>
  );
}
