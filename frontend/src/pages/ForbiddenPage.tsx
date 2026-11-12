import { Button, Result } from 'antd';
import { useNavigate } from 'react-router-dom';

/** Página 403: el usuario está logueado pero su rol no tiene permiso. */
export function ForbiddenPage() {
  const navigate = useNavigate();
  return (
    <Result
      status="403"
      title="403"
      subTitle="No tenés permisos para ver esta página con tu tipo de cuenta."
      extra={
        <Button type="primary" onClick={() => navigate('/')}>
          Volver al inicio
        </Button>
      }
    />
  );
}
