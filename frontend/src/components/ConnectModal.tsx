import { useState } from 'react';
import { Form, Input, Modal } from 'antd';
import { connectionsApi } from '../api/networking';
import { feedback } from '../utils/feedback';
import type { User } from '../types';

interface Props {
  user: User | null;
  eventId?: string;
  onClose: () => void;
  onConnected: (userId: string) => void;
}

/** Modal para enviar una solicitud de conexión con un mensaje opcional de presentación. */
export function ConnectModal({ user, eventId, onClose, onConnected }: Props) {
  const [form] = Form.useForm<{ message: string }>();
  const [sending, setSending] = useState(false);

  const handleOk = async () => {
    if (!user) return;
    const { message } = await form.validateFields();
    setSending(true);
    try {
      await connectionsApi.create({ recipientId: user._id, message, eventId });
      feedback.success(`Solicitud enviada a ${user.name}`);
      onConnected(user._id);
      form.resetFields();
      onClose();
    } catch {
      // el interceptor ya mostró el error
    } finally {
      setSending(false);
    }
  };

  return (
    <Modal
      open={Boolean(user)}
      title={user ? `Conectar con ${user.name}` : ''}
      okText="Enviar solicitud"
      cancelText="Cancelar"
      confirmLoading={sending}
      onOk={handleOk}
      onCancel={onClose}
      destroyOnClose
    >
      <Form form={form} layout="vertical" initialValues={{ message: '' }}>
        <Form.Item
          name="message"
          label="Mensaje de presentación (opcional)"
          rules={[{ max: 500, message: 'Máximo 500 caracteres' }]}
        >
          <Input.TextArea
            rows={4}
            showCount
            maxLength={500}
            placeholder="Hola, me gustaría conectar porque..."
          />
        </Form.Item>
      </Form>
    </Modal>
  );
}
