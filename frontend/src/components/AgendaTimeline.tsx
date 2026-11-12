import { Empty, Space, Tag, Timeline, Typography } from 'antd';
import { EnvironmentOutlined, UserOutlined } from '@ant-design/icons';
import type { AgendaItem } from '../types';
import { formatTime } from '../utils/format';

interface Props {
  items: AgendaItem[];
  /** Si es true, muestra también el nombre del evento (agenda consolidada en "Mis eventos"). */
  showEventTitle?: boolean;
}

/** Agenda de charlas en formato línea de tiempo (Timeline de Ant Design). */
export function AgendaTimeline({ items, showEventTitle = false }: Props) {
  if (items.length === 0) {
    return <Empty description="Todavía no hay sesiones cargadas en la agenda" />;
  }

  return (
    <Timeline
      items={items.map((item) => ({
        key: item._id,
        color: new Date(item.endTime) < new Date() ? 'gray' : 'blue',
        children: (
          <Space direction="vertical" size={0}>
            <Typography.Text strong>
              {formatTime(item.startTime)} - {formatTime(item.endTime)} · {item.title}
            </Typography.Text>
            {showEventTitle && typeof item.event === 'object' && (
              <Tag color="blue">{item.event.title}</Tag>
            )}
            {item.speaker && (
              <Typography.Text type="secondary">
                <UserOutlined /> {item.speaker}
              </Typography.Text>
            )}
            {item.room && (
              <Typography.Text type="secondary">
                <EnvironmentOutlined /> {item.room}
              </Typography.Text>
            )}
            {item.description && (
              <Typography.Paragraph style={{ marginBottom: 0 }}>
                {item.description}
              </Typography.Paragraph>
            )}
          </Space>
        ),
      }))}
    />
  );
}
