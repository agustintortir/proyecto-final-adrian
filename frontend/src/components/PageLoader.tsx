import { Flex, Spin } from 'antd';

/** Indicador de carga mientras se descarga el código de una página (carga diferida). */
export function PageLoader() {
  return (
    <Flex justify="center" align="center" style={{ padding: 80 }}>
      <Spin size="large" />
    </Flex>
  );
}
