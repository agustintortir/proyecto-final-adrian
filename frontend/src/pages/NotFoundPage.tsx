import { Button, Result } from 'antd';
import { useNavigate } from 'react-router-dom';

/** Página 404: cualquier ruta que no existe. */
export function NotFoundPage() {
  const navigate = useNavigate();
  return (
    <Result
      status="404"
      title="404"
      subTitle="La página que buscás no existe."
      extra={
        <Button type="primary" onClick={() => navigate('/')}>
          Volver al inicio
        </Button>
      }
    />
  );
}
