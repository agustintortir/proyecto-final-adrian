import { useEffect, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  Col,
  DatePicker,
  Form,
  Input,
  InputNumber,
  Row,
  Select,
  Skeleton,
  Space,
  Switch,
} from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import { useNavigate, useParams } from 'react-router-dom';
import { eventsApi, type EventPayload } from '../../api/events';
import { getErrorMessage } from '../../api/client';
import { useCatalogs, toOptions } from '../../hooks/useCatalogs';
import { AgendaEditor } from '../../components/AgendaEditor';
import { EventCover } from '../../components/EventCover';
import { ImageUploadButton } from '../../components/ImageUploadButton';
import { PageHeader } from '../../components/PageHeader';
import type { AgendaItem, EventDetail, EventStatus, EventType } from '../../types';
import { EVENT_STATUS_LABELS, EVENT_TYPE_LABELS } from '../../utils/constants';
import { feedback } from '../../utils/feedback';

interface EventFormValues {
  title: string;
  type: EventType;
  description: string;
  location: string;
  isOnline: boolean;
  dates: [Dayjs, Dayjs];
  capacity: number;
  tags: string[];
  status: EventStatus;
}

/**
 * Páginas /organizer/events/new y /organizer/events/:id/edit (mismo componente).
 * - Crear: formulario del evento. Al guardar, redirige a "editar" para cargar agenda y portada.
 * - Editar: formulario + portada + editor de agenda.
 */
export function EventFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const catalogs = useCatalogs();
  const [form] = Form.useForm<EventFormValues>();

  const [event, setEvent] = useState<EventDetail | null>(null);
  const [agenda, setAgenda] = useState<AgendaItem[]>([]);
  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // En modo edición: cargar el evento y completar el formulario
  useEffect(() => {
    if (!id) {
      form.resetFields();
      setEvent(null);
      setAgenda([]);
      return;
    }
    setLoading(true);
    eventsApi
      .getById(id)
      .then((data) => {
        setEvent(data);
        setAgenda(data.agenda);
        form.setFieldsValue({
          ...data,
          dates: [dayjs(data.startDate), dayjs(data.endDate)],
        });
      })
      .catch((err) => setLoadError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [id, form]);

  const handleSubmit = async (values: EventFormValues) => {
    const payload: EventPayload = {
      title: values.title,
      type: values.type,
      description: values.description,
      location: values.location,
      isOnline: values.isOnline,
      startDate: values.dates[0].toISOString(),
      endDate: values.dates[1].toISOString(),
      capacity: values.capacity,
      tags: values.tags ?? [],
      status: values.status,
    };
    setSaving(true);
    try {
      if (id) {
        const updated = await eventsApi.update(id, payload);
        setEvent((prev) => (prev ? { ...prev, ...updated, organizer: prev.organizer } : prev));
        feedback.success('Evento actualizado');
      } else {
        const created = await eventsApi.create(payload);
        feedback.success('Evento creado. Ahora podés cargar la agenda y la portada.');
        navigate(`/organizer/events/${created._id}/edit`, { replace: true });
      }
    } catch {
      /* el interceptor muestra el error del backend */
    } finally {
      setSaving(false);
    }
  };

  const handleCover = async (file: File) => {
    if (!id) return;
    const updated = await eventsApi.uploadCover(id, file);
    setEvent((prev) => (prev ? { ...prev, coverImageUrl: updated.coverImageUrl } : prev));
    feedback.success('Portada actualizada');
  };

  if (loading) return <Skeleton active paragraph={{ rows: 10 }} />;
  if (loadError) return <Alert type="error" showIcon message={loadError} />;
  if (isEdit && event && !event.isOwner) {
    return (
      <Alert
        type="error"
        showIcon
        message="Solo el organizador que creó el evento puede editarlo."
      />
    );
  }

  const statusOptions = (isEdit ? ['draft', 'published', 'finished'] : ['draft', 'published']).map(
    (value) => ({
      value,
      label: EVENT_STATUS_LABELS[value as EventStatus],
    }),
  );

  return (
    <>
      <PageHeader
        title={isEdit ? 'Editar evento' : 'Crear evento'}
        subtitle={
          isEdit
            ? event?.title
            : 'Completá los datos. Después vas a poder cargar la agenda y la portada.'
        }
        extra={
          <Space>
            {isEdit && <Button onClick={() => navigate(`/events/${id}`)}>Ver publicación</Button>}
            <Button onClick={() => navigate('/organizer/dashboard')}>Volver al panel</Button>
          </Space>
        }
      />

      <Row gutter={[24, 24]}>
        <Col xs={24} lg={isEdit ? 14 : 24}>
          <Card title="Datos del evento">
            <Form<EventFormValues>
              form={form}
              layout="vertical"
              onFinish={handleSubmit}
              initialValues={{
                type: 'talk',
                isOnline: false,
                capacity: 50,
                tags: [],
                status: 'published',
              }}
            >
              <Form.Item
                name="title"
                label="Título"
                rules={[
                  { required: true, message: 'El título es obligatorio' },
                  { min: 3, message: 'Mínimo 3 caracteres' },
                ]}
              >
                <Input maxLength={150} />
              </Form.Item>
              <Row gutter={12}>
                <Col xs={24} sm={12}>
                  <Form.Item name="type" label="Tipo" rules={[{ required: true }]}>
                    <Select
                      options={Object.entries(EVENT_TYPE_LABELS).map(([value, label]) => ({
                        value,
                        label,
                      }))}
                    />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={12}>
                  <Form.Item name="status" label="Estado" rules={[{ required: true }]}>
                    <Select options={statusOptions} />
                  </Form.Item>
                </Col>
              </Row>
              <Form.Item
                name="description"
                label="Descripción"
                rules={[
                  { required: true, message: 'La descripción es obligatoria' },
                  { min: 10, message: 'Mínimo 10 caracteres' },
                ]}
              >
                <Input.TextArea rows={5} maxLength={5000} showCount />
              </Form.Item>
              <Row gutter={12}>
                <Col xs={24} sm={16}>
                  <Form.Item
                    name="location"
                    label="Lugar o link"
                    rules={[{ required: true, message: 'Indicá el lugar' }]}
                  >
                    <Input maxLength={200} />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={8}>
                  <Form.Item name="isOnline" label="Online" valuePropName="checked">
                    <Switch />
                  </Form.Item>
                </Col>
              </Row>
              <Form.Item
                name="dates"
                label="Fecha y hora de inicio y fin"
                rules={[
                  { required: true, message: 'Indicá las fechas' },
                  {
                    validator: (_, value?: [Dayjs, Dayjs]) =>
                      !value || value[1].isAfter(value[0])
                        ? Promise.resolve()
                        : Promise.reject(new Error('El fin debe ser posterior al inicio')),
                  },
                ]}
              >
                <DatePicker.RangePicker
                  showTime={{ format: 'HH:mm' }}
                  format="DD/MM/YYYY HH:mm"
                  style={{ width: '100%' }}
                  disabledDate={isEdit ? undefined : (date) => date.isBefore(dayjs(), 'day')}
                />
              </Form.Item>
              <Row gutter={12}>
                <Col xs={24} sm={8}>
                  <Form.Item
                    name="capacity"
                    label="Cupo"
                    rules={[
                      { required: true, message: 'Indicá el cupo' },
                      { type: 'number', min: 1, message: 'Mínimo 1' },
                    ]}
                  >
                    <InputNumber min={1} max={100000} style={{ width: '100%' }} />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={16}>
                  <Form.Item
                    name="tags"
                    label="Etiquetas"
                    extra="Elegí de la lista o escribí y presioná Enter."
                  >
                    <Select mode="tags" maxCount={15} options={toOptions(catalogs?.interests)} />
                  </Form.Item>
                </Col>
              </Row>
              <Button type="primary" htmlType="submit" loading={saving}>
                {isEdit ? 'Guardar cambios' : 'Crear evento'}
              </Button>
            </Form>
          </Card>
        </Col>

        {isEdit && event && (
          <Col xs={24} lg={10}>
            <Card title="Portada" style={{ marginBottom: 24 }} styles={{ body: { padding: 0 } }}>
              <EventCover
                type={event.type}
                coverImageUrl={event.coverImageUrl}
                title={event.title}
                height={180}
              />
              <div style={{ padding: 16 }}>
                <ImageUploadButton label="Subir portada" onUpload={handleCover} />
              </div>
            </Card>
          </Col>
        )}
      </Row>

      {isEdit && event && (
        <Card title="Agenda del evento" style={{ marginTop: 24 }}>
          <AgendaEditor
            eventId={event._id}
            eventStart={event.startDate}
            eventEnd={event.endDate}
            items={agenda}
            onChange={setAgenda}
          />
        </Card>
      )}
    </>
  );
}
