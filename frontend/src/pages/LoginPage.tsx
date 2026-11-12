import { useState } from 'react';
import { Alert, Button, Divider, Form, Input, Space, Typography } from 'antd';
import { LockOutlined, MailOutlined } from '@ant-design/icons';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { homePathFor, useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../api/client';

interface LoginForm {
  email: string;
  password: string;
}

/** Página /login */
export function LoginPage() {
  const { login, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [form] = Form.useForm<LoginForm>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Si ya está logueado, no tiene sentido mostrar el login
  if (isAuthenticated) return <Navigate to={homePathFor(user)} replace />;

  const sessionExpired = searchParams.get('expired') === '1';
  const from = (location.state as { from?: string } | null)?.from;

  const handleSubmit = async (values: LoginForm) => {
    setLoading(true);
    setError(null);
    try {
      const loggedUser = await login(values.email, values.password);
      navigate(from ?? homePathFor(loggedUser), { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  // Botones para completar rápido las cuentas de demo (útil en la defensa)
  const fillDemo = (email: string) => form.setFieldsValue({ email, password: 'Demo1234!' });

  return (
    <>
      <Typography.Title level={4} style={{ textAlign: 'center' }}>
        Iniciar sesión
      </Typography.Title>

      {sessionExpired && (
        <Alert
          type="warning"
          showIcon
          message="Tu sesión expiró. Iniciá sesión nuevamente."
          style={{ marginBottom: 16 }}
        />
      )}
      {error && <Alert type="error" showIcon message={error} style={{ marginBottom: 16 }} />}

      <Form form={form} layout="vertical" onFinish={handleSubmit} requiredMark={false}>
        <Form.Item
          name="email"
          label="Email"
          rules={[
            { required: true, message: 'Ingresá tu email' },
            { type: 'email', message: 'El email no es válido' },
          ]}
        >
          <Input prefix={<MailOutlined />} placeholder="tu@email.com" autoComplete="email" />
        </Form.Item>
        <Form.Item
          name="password"
          label="Contraseña"
          rules={[{ required: true, message: 'Ingresá tu contraseña' }]}
        >
          <Input.Password
            prefix={<LockOutlined />}
            placeholder="********"
            autoComplete="current-password"
          />
        </Form.Item>
        <Button type="primary" htmlType="submit" block loading={loading}>
          Ingresar
        </Button>
      </Form>

      <Divider plain>Cuentas de demostración</Divider>
      <Space wrap style={{ width: '100%', justifyContent: 'center' }}>
        <Button size="small" onClick={() => fillDemo('organizador@demo.com')}>
          Organizador
        </Button>
        <Button size="small" onClick={() => fillDemo('participante@demo.com')}>
          Participante
        </Button>
      </Space>

      <Typography.Paragraph style={{ textAlign: 'center', marginTop: 16, marginBottom: 0 }}>
        ¿No tenés cuenta? <Link to="/register">Registrate</Link>
      </Typography.Paragraph>
    </>
  );
}
