import { useState } from 'react';
import { Alert, Button, Col, Form, Input, Radio, Row, Select, Typography } from 'antd';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { homePathFor, useAuth } from '../context/AuthContext';
import { toOptions, useCatalogs } from '../hooks/useCatalogs';
import { getErrorMessage } from '../api/client';
import type { RegisterPayload } from '../api/auth';
import { feedback } from '../utils/feedback';

type RegisterForm = RegisterPayload & { confirmPassword: string };

/** Página /register: alta de usuario con elección de rol, rubro e intereses. */
export function RegisterPage() {
  const { register, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const catalogs = useCatalogs();
  const [form] = Form.useForm<RegisterForm>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const role = Form.useWatch('role', form);

  if (isAuthenticated) return <Navigate to={homePathFor(user)} replace />;

  const handleSubmit = async ({ confirmPassword: _confirm, ...values }: RegisterForm) => {
    setLoading(true);
    setError(null);
    try {
      const newUser = await register(values);
      feedback.success(`¡Bienvenido/a, ${newUser.name}!`);
      navigate(homePathFor(newUser), { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Typography.Title level={4} style={{ textAlign: 'center' }}>
        Crear cuenta
      </Typography.Title>
      {error && <Alert type="error" showIcon message={error} style={{ marginBottom: 16 }} />}

      <Form
        form={form}
        layout="vertical"
        onFinish={handleSubmit}
        initialValues={{ role: 'participant', interests: [] }}
        requiredMark="optional"
      >
        <Form.Item name="role" label="¿Cómo vas a usar la plataforma?" rules={[{ required: true }]}>
          <Radio.Group
            optionType="button"
            buttonStyle="solid"
            style={{ width: '100%', display: 'flex' }}
          >
            <Radio.Button value="participant" style={{ flex: 1, textAlign: 'center' }}>
              Participante
            </Radio.Button>
            <Radio.Button value="organizer" style={{ flex: 1, textAlign: 'center' }}>
              Organizador
            </Radio.Button>
          </Radio.Group>
        </Form.Item>

        <Form.Item
          name="name"
          label="Nombre completo"
          rules={[
            { required: true, message: 'Ingresá tu nombre' },
            { min: 2, message: 'Mínimo 2 caracteres' },
          ]}
        >
          <Input maxLength={100} />
        </Form.Item>

        <Form.Item
          name="email"
          label="Email"
          rules={[
            { required: true, message: 'Ingresá tu email' },
            { type: 'email', message: 'El email no es válido' },
          ]}
        >
          <Input autoComplete="email" />
        </Form.Item>

        <Row gutter={12}>
          <Col xs={24} sm={12}>
            <Form.Item
              name="password"
              label="Contraseña"
              rules={[
                { required: true, message: 'Ingresá una contraseña' },
                { min: 8, message: 'Mínimo 8 caracteres' },
              ]}
            >
              <Input.Password autoComplete="new-password" />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item
              name="confirmPassword"
              label="Repetir contraseña"
              dependencies={['password']}
              rules={[
                { required: true, message: 'Repetí la contraseña' },
                ({ getFieldValue }) => ({
                  validator: (_, value) =>
                    !value || getFieldValue('password') === value
                      ? Promise.resolve()
                      : Promise.reject(new Error('Las contraseñas no coinciden')),
                }),
              ]}
            >
              <Input.Password autoComplete="new-password" />
            </Form.Item>
          </Col>
        </Row>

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

        <Form.Item
          name="industry"
          label="Rubro"
          rules={[
            {
              required: role === 'participant',
              message: 'Elegí tu rubro (se usa para las sugerencias)',
            },
          ]}
        >
          <Select
            allowClear
            placeholder="Elegí un rubro"
            options={toOptions(catalogs?.industries)}
            loading={!catalogs}
          />
        </Form.Item>

        {role === 'participant' && (
          <Form.Item
            name="interests"
            label="Intereses"
            extra="Los usamos para sugerirte personas con quienes conectar."
            rules={[{ type: 'array', max: 10, message: 'Máximo 10 intereses' }]}
          >
            <Select
              mode="multiple"
              placeholder="Elegí tus intereses"
              options={toOptions(catalogs?.interests)}
            />
          </Form.Item>
        )}

        <Button type="primary" htmlType="submit" block loading={loading}>
          Crear cuenta
        </Button>
      </Form>

      <Typography.Paragraph style={{ textAlign: 'center', marginTop: 16, marginBottom: 0 }}>
        ¿Ya tenés cuenta? <Link to="/login">Iniciá sesión</Link>
      </Typography.Paragraph>
    </>
  );
}
