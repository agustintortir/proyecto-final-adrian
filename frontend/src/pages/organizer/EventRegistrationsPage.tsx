import { useEffect, useMemo, useState } from 'react';
import { Alert, Button, Card, Input, Skeleton, Space, Table, Tag } from 'antd';
import { FileExcelOutlined, FileTextOutlined } from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';
import { registrationsApi } from '../../api/registrations';
import { getErrorMessage } from '../../api/client';
import { PageHeader } from '../../components/PageHeader';
import { UserAvatar } from '../../components/UserAvatar';
import type { EventRegistrations, User } from '../../types';
import { formatShortDateTime } from '../../utils/format';
import { feedback } from '../../utils/feedback';

type Row = EventRegistrations['registrations'][number];

/** Página /organizer/events/:id/registrations: tabla de inscriptos + descargas CSV/Excel. */
export function EventRegistrationsPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState<EventRegistrations | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [downloading, setDownloading] = useState<'csv' | 'xlsx' | null>(null);

  useEffect(() => {
    registrationsApi
      .byEvent(id)
      .then(setData)
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [id]);

  // Búsqueda en el cliente (nombre, email, empresa)
  const rows = useMemo(() => {
    const term = search.trim().toLowerCase();
    const list = data?.registrations ?? [];
    if (!term) return list;
    return list.filter(({ user }) =>
      [user.name, user.email, user.company].some((field) => field?.toLowerCase().includes(term)),
    );
  }, [data, search]);

  const download = async (format: 'csv' | 'xlsx') => {
    setDownloading(format);
    try {
      await registrationsApi.export(id, format);
      feedback.success('Descarga iniciada');
    } catch {
      /* error ya notificado */
    } finally {
      setDownloading(null);
    }
  };

  if (loading) return <Skeleton active paragraph={{ rows: 8 }} />;
  if (error || !data)
    return <Alert type="error" showIcon message={error ?? 'No se pudo cargar el listado'} />;

  return (
    <>
      <PageHeader
        title="Inscriptos"
        subtitle={`${data.event.title} · ${data.registrations.length} de ${data.event.capacity} lugares ocupados`}
        extra={<Button onClick={() => navigate('/organizer/dashboard')}>Volver al panel</Button>}
      />
      <Card>
        <Space wrap style={{ marginBottom: 16, width: '100%', justifyContent: 'space-between' }}>
          <Input.Search
            allowClear
            placeholder="Buscar por nombre, email o empresa"
            style={{ width: 320, maxWidth: '100%' }}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Space wrap>
            <Button
              icon={<FileTextOutlined />}
              loading={downloading === 'csv'}
              disabled={data.registrations.length === 0}
              onClick={() => download('csv')}
            >
              Descargar CSV
            </Button>
            <Button
              type="primary"
              icon={<FileExcelOutlined />}
              loading={downloading === 'xlsx'}
              disabled={data.registrations.length === 0}
              onClick={() => download('xlsx')}
            >
              Descargar Excel
            </Button>
          </Space>
        </Space>

        <Table<Row>
          rowKey="_id"
          dataSource={rows}
          scroll={{ x: 1000 }}
          pagination={{ pageSize: 10, hideOnSinglePage: true }}
          locale={{ emptyText: 'Todavía no hay inscriptos' }}
          columns={[
            {
              title: 'Nombre',
              key: 'name',
              sorter: (a, b) => a.user.name.localeCompare(b.user.name),
              render: (_, { user }) => (
                <Space>
                  <UserAvatar name={user.name} avatarUrl={user.avatarUrl} size="small" />
                  {user.name}
                </Space>
              ),
            },
            { title: 'Email', key: 'email', render: (_, { user }) => user.email },
            { title: 'Empresa', key: 'company', render: (_, { user }) => user.company },
            { title: 'Cargo', key: 'position', render: (_, { user }) => user.position },
            { title: 'Rubro', key: 'industry', render: (_, { user }) => user.industry },
            {
              title: 'Intereses',
              key: 'interests',
              render: (_, { user }: { user: User }) => (
                <Space size={[2, 2]} wrap>
                  {user.interests.map((interest) => (
                    <Tag key={interest}>{interest}</Tag>
                  ))}
                </Space>
              ),
            },
            {
              title: 'Inscripción',
              dataIndex: 'registeredAt',
              sorter: (a, b) =>
                new Date(a.registeredAt).getTime() - new Date(b.registeredAt).getTime(),
              render: (date: string) => formatShortDateTime(date),
            },
          ]}
        />
      </Card>
    </>
  );
}
