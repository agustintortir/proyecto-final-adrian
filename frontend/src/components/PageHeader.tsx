import type { ReactNode } from 'react';
import { Flex, Typography } from 'antd';

interface Props {
  title: ReactNode;
  subtitle?: ReactNode;
  extra?: ReactNode;
}

/** Encabezado estándar de cada página: título, subtítulo y acciones a la derecha. */
export function PageHeader({ title, subtitle, extra }: Props) {
  return (
    <Flex
      justify="space-between"
      align="flex-start"
      wrap="wrap"
      gap={12}
      style={{ marginBottom: 24 }}
    >
      <div>
        <Typography.Title level={2} style={{ margin: 0 }}>
          {title}
        </Typography.Title>
        {subtitle && <Typography.Text type="secondary">{subtitle}</Typography.Text>}
      </div>
      {extra}
    </Flex>
  );
}
