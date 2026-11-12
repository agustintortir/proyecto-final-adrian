import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  Col,
  Divider,
  Empty,
  Input,
  Pagination,
  Row,
  Select,
  Skeleton,
  Tag,
  Typography,
} from 'antd';
import {
  BulbOutlined,
  CheckOutlined,
  ClockCircleOutlined,
  MessageOutlined,
  UserAddOutlined,
} from '@ant-design/icons';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { networkingApi } from '../../api/networking';
import { registrationsApi } from '../../api/registrations';
import { usersApi, type DirectoryFilters } from '../../api/users';
import { getErrorMessage } from '../../api/client';
import { toOptions, useCatalogs } from '../../hooks/useCatalogs';
import { ConnectModal } from '../../components/ConnectModal';
import { PageHeader } from '../../components/PageHeader';
import { UserCard } from '../../components/UserCard';
import type { DirectoryUser, Paginated, Suggestion, User } from '../../types';

/**
 * Página /networking:
 *  1) Sugerencias de personas para conectar (con el motivo del match)
 *  2) Directorio de participantes con filtros por rubro e interés
 */
export function NetworkingPage() {
  const navigate = useNavigate();
  const catalogs = useCatalogs();
  const [searchParams, setSearchParams] = useSearchParams();
  const eventId = searchParams.get('eventId') ?? undefined;

  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(true);
  const [suggestionsError, setSuggestionsError] = useState<string | null>(null);
  const [myEvents, setMyEvents] = useState<{ value: string; label: string }[]>([]);

  const [filters, setFilters] = useState<DirectoryFilters>({ page: 1, limit: 9 });
  const [directory, setDirectory] = useState<Paginated<DirectoryUser> | null>(null);
  const [loadingDirectory, setLoadingDirectory] = useState(true);

  const [connectTo, setConnectTo] = useState<User | null>(null);
  // Personas a las que ya les mandé solicitud en esta pantalla (para actualizar el botón al instante)
  const [requested, setRequested] = useState<Set<string>>(new Set());

  // Mis eventos (para el filtro "sugerencias en este evento")
  useEffect(() => {
    registrationsApi
      .mine()
      .then((data) =>
        setMyEvents(
          data.registrations.map(({ event }) => ({ value: event._id, label: event.title })),
        ),
      )
      .catch(() => undefined);
  }, []);

  const loadSuggestions = useCallback(() => {
    setLoadingSuggestions(true);
    setSuggestionsError(null);
    networkingApi
      .suggestions({ eventId, limit: 9 })
      .then(setSuggestions)
      .catch((err) => setSuggestionsError(getErrorMessage(err)))
      .finally(() => setLoadingSuggestions(false));
  }, [eventId]);

  useEffect(loadSuggestions, [loadSuggestions]);

  useEffect(() => {
    setLoadingDirectory(true);
    usersApi
      .directory(filters)
      .then(setDirectory)
      .catch(() => setDirectory(null))
      .finally(() => setLoadingDirectory(false));
  }, [filters]);

  const updateFilters = (changes: Partial<DirectoryFilters>) =>
    setFilters((prev) => ({ ...prev, ...changes, page: 1 }));

  /** Botón según el estado de la conexión con esa persona. */
  const connectionButton = (person: DirectoryUser | User) => {
    const status = requested.has(person._id)
      ? 'pending'
      : 'connectionStatus' in person
        ? person.connectionStatus
        : 'none';
    if (status === 'accepted' && 'connectionId' in person && person.connectionId) {
      return (
        <Button
          type="link"
          icon={<MessageOutlined />}
          onClick={() => navigate(`/messages/${person.connectionId}`)}
        >
          Enviar mensaje
        </Button>
      );
    }
    if (status === 'pending')
      return (
        <Button type="link" icon={<ClockCircleOutlined />} disabled>
          Solicitud pendiente
        </Button>
      );
    if (status === 'rejected')
      return (
        <Button type="link" icon={<CheckOutlined />} disabled>
          No disponible
        </Button>
      );
    return (
      <Button type="link" icon={<UserAddOutlined />} onClick={() => setConnectTo(person)}>
        Conectar
      </Button>
    );
  };

  return (
    <>
      <PageHeader
        title="Networking"
        subtitle="Encontrá personas con tu mismo rubro, intereses o eventos"
      />

      {/* ---------- Sugerencias ---------- */}
      <Card
        title={
          <span>
            <BulbOutlined /> Sugerencias para vos
          </span>
        }
        extra={
          <Select
            allowClear
            placeholder="Solo de un evento"
            style={{ minWidth: 220 }}
            value={eventId}
            options={myEvents}
            onChange={(value?: string) => setSearchParams(value ? { eventId: value } : {})}
          />
        }
        style={{ marginBottom: 24 }}
      >
        <Typography.Paragraph type="secondary">
          Puntaje = 3 × mismo rubro + 2 × cada interés en común + 1 × cada evento en común.
        </Typography.Paragraph>
        {suggestionsError && <Alert type="error" showIcon message={suggestionsError} />}
        {loadingSuggestions ? (
          <Skeleton active />
        ) : suggestions.length === 0 ? (
          <Empty description="No encontramos sugerencias. Completá tus intereses o inscribite a eventos." />
        ) : (
          <Row gutter={[16, 16]}>
            {suggestions.map((suggestion) => (
              <Col xs={24} sm={12} lg={8} key={suggestion.user._id}>
                <UserCard user={suggestion.user} actions={[connectionButton(suggestion.user)]}>
                  <Tag color="green" style={{ marginBottom: 8 }}>
                    Puntaje de afinidad: {suggestion.score}
                  </Tag>
                  <ul style={{ paddingLeft: 18, margin: 0 }}>
                    {suggestion.reasons.map((reason) => (
                      <li key={reason}>
                        <Typography.Text>{reason}</Typography.Text>
                      </li>
                    ))}
                  </ul>
                </UserCard>
              </Col>
            ))}
          </Row>
        )}
      </Card>

      {/* ---------- Directorio ---------- */}
      <Divider orientation="left">Directorio de participantes</Divider>
      <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
        <Col xs={24} md={10}>
          <Input.Search
            allowClear
            placeholder="Buscar por nombre, empresa o cargo"
            onSearch={(search) => updateFilters({ search: search || undefined })}
          />
        </Col>
        <Col xs={24} sm={12} md={7}>
          <Select
            allowClear
            placeholder="Rubro"
            style={{ width: '100%' }}
            options={toOptions(catalogs?.industries)}
            onChange={(industry?: string) => updateFilters({ industry })}
          />
        </Col>
        <Col xs={24} sm={12} md={7}>
          <Select
            allowClear
            placeholder="Interés"
            style={{ width: '100%' }}
            options={toOptions(catalogs?.interests)}
            onChange={(interest?: string) => updateFilters({ interest })}
          />
        </Col>
      </Row>

      {loadingDirectory ? (
        <Skeleton active />
      ) : !directory || directory.items.length === 0 ? (
        <Empty description="No hay participantes con esos filtros" />
      ) : (
        <>
          <Row gutter={[16, 16]}>
            {directory.items.map((person) => (
              <Col xs={24} sm={12} lg={8} key={person._id}>
                <UserCard user={person} actions={[connectionButton(person)]} />
              </Col>
            ))}
          </Row>
          <Pagination
            style={{ marginTop: 24 }}
            align="center"
            current={directory.page}
            pageSize={directory.limit}
            total={directory.total}
            showSizeChanger={false}
            onChange={(page) => setFilters((prev) => ({ ...prev, page }))}
          />
        </>
      )}

      <ConnectModal
        user={connectTo}
        eventId={eventId}
        onClose={() => setConnectTo(null)}
        onConnected={(userId) => {
          setRequested((prev) => new Set(prev).add(userId));
          loadSuggestions();
        }}
      />
    </>
  );
}
