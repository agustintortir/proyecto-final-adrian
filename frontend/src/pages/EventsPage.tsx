import { useEffect, useState } from 'react';
import {
  Alert,
  Card,
  Col,
  DatePicker,
  Empty,
  Input,
  Pagination,
  Row,
  Segmented,
  Select,
  Skeleton,
} from 'antd';
import type { Dayjs } from 'dayjs';
import { eventsApi, type EventFilters } from '../api/events';
import { getErrorMessage } from '../api/client';
import { EventCard } from '../components/EventCard';
import { PageHeader } from '../components/PageHeader';
import type { EventType, NetworkingEvent, Paginated } from '../types';
import { EVENT_TYPE_LABELS } from '../utils/constants';

const PAGE_SIZE = 9;

/** Página /events: explorador de eventos con filtros (tipo, texto, fechas) y paginado. */
export function EventsPage() {
  const [filters, setFilters] = useState<EventFilters>({
    when: 'upcoming',
    page: 1,
    limit: PAGE_SIZE,
  });
  const [data, setData] = useState<Paginated<NetworkingEvent> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Cada vez que cambian los filtros, se vuelve a pedir la lista al backend
  useEffect(() => {
    setLoading(true);
    setError(null);
    eventsApi
      .list(filters)
      .then(setData)
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [filters]);

  /** Cambia un filtro y vuelve a la página 1. */
  const updateFilters = (changes: Partial<EventFilters>) =>
    setFilters((prev) => ({ ...prev, ...changes, page: 1 }));

  const handleDates = (range: [Dayjs | null, Dayjs | null] | null) =>
    updateFilters({
      from: range?.[0]?.format('YYYY-MM-DD'),
      to: range?.[1]?.format('YYYY-MM-DD'),
    });

  return (
    <>
      <PageHeader
        title="Eventos"
        subtitle="Charlas, ferias y rondas de negocios para hacer networking"
      />

      <Card style={{ marginBottom: 24 }}>
        <Row gutter={[12, 12]}>
          <Col xs={24} md={8}>
            <Input.Search
              placeholder="Buscar por título, lugar o tema"
              allowClear
              onSearch={(search) => updateFilters({ search: search || undefined })}
            />
          </Col>
          <Col xs={24} sm={12} md={5}>
            <Select<EventType>
              allowClear
              placeholder="Tipo de evento"
              style={{ width: '100%' }}
              onChange={(type) => updateFilters({ type })}
              options={Object.entries(EVENT_TYPE_LABELS).map(([value, label]) => ({
                value: value as EventType,
                label,
              }))}
            />
          </Col>
          <Col xs={24} sm={12} md={6}>
            <DatePicker.RangePicker
              style={{ width: '100%' }}
              format="DD/MM/YYYY"
              placeholder={['Desde', 'Hasta']}
              onChange={(range) => handleDates(range as [Dayjs | null, Dayjs | null] | null)}
            />
          </Col>
          <Col xs={24} md={5}>
            <Segmented
              block
              value={filters.when}
              onChange={(when) => updateFilters({ when: when as EventFilters['when'] })}
              options={[
                { label: 'Próximos', value: 'upcoming' },
                { label: 'Pasados', value: 'past' },
                { label: 'Todos', value: 'all' },
              ]}
            />
          </Col>
        </Row>
      </Card>

      {error && <Alert type="error" showIcon message={error} style={{ marginBottom: 16 }} />}

      {loading ? (
        <Row gutter={[16, 16]}>
          {Array.from({ length: 3 }).map((_, index) => (
            <Col xs={24} sm={12} lg={8} key={index}>
              <Card>
                <Skeleton active />
              </Card>
            </Col>
          ))}
        </Row>
      ) : !data || data.items.length === 0 ? (
        <Empty description="No hay eventos que coincidan con la búsqueda" style={{ padding: 48 }} />
      ) : (
        <>
          <Row gutter={[16, 16]}>
            {data.items.map((event) => (
              <Col xs={24} sm={12} lg={8} key={event._id}>
                <EventCard event={event} />
              </Col>
            ))}
          </Row>
          <Pagination
            style={{ marginTop: 24, textAlign: 'center' }}
            align="center"
            current={data.page}
            pageSize={data.limit}
            total={data.total}
            onChange={(page) => setFilters((prev) => ({ ...prev, page }))}
            showSizeChanger={false}
          />
        </>
      )}
    </>
  );
}
