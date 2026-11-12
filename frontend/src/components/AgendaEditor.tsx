import { useState } from 'react';
import { Button, DatePicker, Form, Input, Modal, Popconfirm, Space, Table } from 'antd';
import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons';
import dayjs, { type Dayjs } from 'dayjs';
import { agendaApi } from '../api/agenda';
import type { AgendaItem } from '../types';
import { formatShortDateTime, formatTime } from '../utils/format';
import { feedback } from '../utils/feedback';

interface Props {
  eventId: string;
  eventStart: string;
  eventEnd: string;
  items: AgendaItem[];
  onChange: (items: AgendaItem[]) => void;
}

interface AgendaFormValues {
  title: string;
  speaker?: string;
  room?: string;
  description?: string;
  range: [Dayjs, Dayjs];
}

/** Editor de la agenda de un evento: tabla de sesiones + modal para agregar/editar. */
export function AgendaEditor({ eventId, eventStart, eventEnd, items, onChange }: Props) {
  const [form] = Form.useForm<AgendaFormValues>();
  const [editing, setEditing] = useState<AgendaItem | null>(null);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const sortByStart = (list: AgendaItem[]) =>
    [...list].sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());

  const openNew = () => {
    setEditing(null);
    form.resetFields();
    form.setFieldsValue({ range: [dayjs(eventStart), dayjs(eventStart).add(1, 'hour')] });
    setOpen(true);
  };

  const openEdit = (item: AgendaItem) => {
    setEditing(item);
    form.setFieldsValue({
      title: item.title,
      speaker: item.speaker,
      room: item.room,
      description: item.description,
      range: [dayjs(item.startTime), dayjs(item.endTime)],
    });
    setOpen(true);
  };

  const handleSave = async () => {
    const values = await form.validateFields();
    const payload = {
      title: values.title,
      speaker: values.speaker ?? '',
      room: values.room ?? '',
      description: values.description ?? '',
      startTime: values.range[0].toISOString(),
      endTime: values.range[1].toISOString(),
    };
    setSaving(true);
    try {
      if (editing) {
        const updated = await agendaApi.update(editing._id, payload);
        onChange(sortByStart(items.map((item) => (item._id === updated._id ? updated : item))));
        feedback.success('Sesión actualizada');
      } else {
        const created = await agendaApi.create(eventId, payload);
        onChange(sortByStart([...items, created]));
        feedback.success('Sesión agregada');
      }
      setOpen(false);
    } catch {
      // el interceptor ya mostró el error del backend (ej: fuera del horario del evento)
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: AgendaItem) => {
    try {
      await agendaApi.remove(item._id);
      onChange(items.filter((current) => current._id !== item._id));
      feedback.success('Sesión eliminada');
    } catch {
      /* error ya notificado */
    }
  };

  return (
    <>
      <Button type="dashed" icon={<PlusOutlined />} onClick={openNew} style={{ marginBottom: 16 }}>
        Agregar sesión
      </Button>
      <Table<AgendaItem>
        rowKey="_id"
        dataSource={items}
        pagination={false}
        size="small"
        scroll={{ x: 600 }}
        locale={{ emptyText: 'Todavía no hay sesiones en la agenda' }}
        columns={[
          {
            title: 'Horario',
            key: 'time',
            width: 130,
            render: (_, item) => `${formatTime(item.startTime)} - ${formatTime(item.endTime)}`,
          },
          { title: 'Título', dataIndex: 'title' },
          { title: 'Orador', dataIndex: 'speaker' },
          { title: 'Sala', dataIndex: 'room' },
          {
            title: 'Acciones',
            key: 'actions',
            width: 110,
            render: (_, item) => (
              <Space>
                <Button size="small" icon={<EditOutlined />} onClick={() => openEdit(item)} />
                <Popconfirm
                  title="¿Eliminar esta sesión?"
                  okText="Eliminar"
                  cancelText="Cancelar"
                  onConfirm={() => handleDelete(item)}
                >
                  <Button size="small" danger icon={<DeleteOutlined />} />
                </Popconfirm>
              </Space>
            ),
          },
        ]}
      />

      <Modal
        open={open}
        title={editing ? 'Editar sesión' : 'Nueva sesión'}
        okText="Guardar"
        cancelText="Cancelar"
        confirmLoading={saving}
        onOk={handleSave}
        onCancel={() => setOpen(false)}
        destroyOnClose
      >
        <Form form={form} layout="vertical">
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
          <Form.Item
            name="range"
            label={`Horario (el evento es de ${formatShortDateTime(eventStart)} a ${formatShortDateTime(eventEnd)})`}
            rules={[
              { required: true, message: 'Indicá el horario' },
              {
                // Validación en el cliente: dentro del horario del evento (el backend también lo valida)
                validator: (_, value?: [Dayjs, Dayjs]) => {
                  if (!value) return Promise.resolve();
                  const [start, end] = value;
                  if (!end.isAfter(start))
                    return Promise.reject(new Error('El fin debe ser posterior al inicio'));
                  if (start.isBefore(dayjs(eventStart)) || end.isAfter(dayjs(eventEnd))) {
                    return Promise.reject(
                      new Error('La sesión debe estar dentro del horario del evento'),
                    );
                  }
                  return Promise.resolve();
                },
              },
            ]}
          >
            <DatePicker.RangePicker
              showTime={{ format: 'HH:mm' }}
              format="DD/MM/YYYY HH:mm"
              style={{ width: '100%' }}
            />
          </Form.Item>
          <Form.Item name="speaker" label="Orador">
            <Input maxLength={100} />
          </Form.Item>
          <Form.Item name="room" label="Sala">
            <Input maxLength={100} />
          </Form.Item>
          <Form.Item name="description" label="Descripción">
            <Input.TextArea rows={3} maxLength={1000} />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
}
