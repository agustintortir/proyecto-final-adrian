import { useEffect, useState } from 'react';
import { Button, Card, Col, Flex, Form, Input, Row, Select, Skeleton, Tag, Typography } from 'antd';
import { usersApi, type UpdateProfilePayload } from '../api/users';
import { useAuth } from '../context/AuthContext';
import { toOptions, useCatalogs } from '../hooks/useCatalogs';
import { ImageUploadButton } from '../components/ImageUploadButton';
import { PageHeader } from '../components/PageHeader';
import { UserAvatar } from '../components/UserAvatar';
import { ROLE_LABELS } from '../utils/constants';
import { feedback } from '../utils/feedback';

/** Página /profile: editar datos personales y subir foto (avatar). */
export function ProfilePage() {
  const { user, updateUser } = useAuth();
  const catalogs = useCatalogs();
  const [form] = Form.useForm<UpdateProfilePayload>();
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) form.setFieldsValue(user);
  }, [user, form]);

  if (!user) return <Skeleton active />;

  const handleSave = async (values: UpdateProfilePayload) => {
    setSaving(true);
    try {
      // Si se limpió el rubro, mandamos "" para que el backend lo borre
      const updated = await usersApi.updateMe({ ...values, industry: values.industry ?? '' });
      updateUser(updated);
      feedback.success('Perfil actualizado');
    } catch {
      /* error ya notificado */
    } finally {
      setSaving(false);
    }
  };

  const handleAvatar = async (file: File) => {
    const updated = await usersApi.uploadAvatar(file);
    updateUser(updated);
    feedback.success('Foto actualizada');
  };

  return (
    <>
      <PageHeader
        title="Mi perfil"
        subtitle="Tus datos ayudan a que otros participantes te encuentren"
      />
      <Row gutter={[24, 24]}>
        <Col xs={24} md={8}>
          <Card>
            <Flex vertical align="center" gap={12}>
              <UserAvatar name={user.name} avatarUrl={user.avatarUrl} size={120} />
              <Typography.Title level={4} style={{ margin: 0 }}>
                {user.name}
              </Typography.Title>
              <Typography.Text type="secondary">{user.email}</Typography.Text>
              <Tag color="blue">{ROLE_LABELS[user.role]}</Tag>
              <ImageUploadButton label="Cambiar foto" onUpload={handleAvatar} />
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                JPG, PNG o WEBP. Máximo 2 MB.
              </Typography.Text>
            </Flex>
          </Card>
        </Col>
        <Col xs={24} md={16}>
          <Card title="Datos del perfil">
            <Form form={form} layout="vertical" onFinish={handleSave}>
              <Form.Item
                name="name"
                label="Nombre completo"
                rules={[
                  { required: true, message: 'El nombre es obligatorio' },
                  { min: 2, message: 'Mínimo 2 caracteres' },
                ]}
              >
                <Input maxLength={100} />
              </Form.Item>
              <Row gutter={12}>
                <Col xs={24} sm={12}>
                  <Form.Item name="company" label="Empresa">
                    <Input maxLength={100} />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={12}>
                  <Form.Item name="position" label="Cargo">
                    <Input maxLength={100} />
                  </Form.Item>
                </Col>
              </Row>
              <Form.Item name="industry" label="Rubro">
                <Select allowClear options={toOptions(catalogs?.industries)} loading={!catalogs} />
              </Form.Item>
              {user.role === 'participant' && (
                <Form.Item
                  name="interests"
                  label="Intereses"
                  rules={[{ type: 'array', max: 10, message: 'Máximo 10' }]}
                >
                  <Select
                    mode="multiple"
                    options={toOptions(catalogs?.interests)}
                    loading={!catalogs}
                  />
                </Form.Item>
              )}
              <Form.Item name="bio" label="Sobre mí">
                <Input.TextArea rows={3} maxLength={500} showCount />
              </Form.Item>
              <Form.Item
                name="linkedinUrl"
                label="LinkedIn"
                rules={[{ type: 'url', message: 'Ingresá una URL válida (https://...)' }]}
              >
                <Input placeholder="https://www.linkedin.com/in/usuario" />
              </Form.Item>
              <Button type="primary" htmlType="submit" loading={saving}>
                Guardar cambios
              </Button>
            </Form>
          </Card>
        </Col>
      </Row>
    </>
  );
}
