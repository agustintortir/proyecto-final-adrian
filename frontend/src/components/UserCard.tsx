import type { ReactNode } from 'react';
import { Card, Flex, Space, Tag, Typography } from 'antd';
import type { User } from '../types';
import { UserAvatar } from './UserAvatar';

interface Props {
  user: User;
  /** Contenido extra (motivos de la sugerencia, etc.) */
  children?: ReactNode;
  /** Botones de acción (Conectar, etc.) */
  actions?: ReactNode[];
}

/** Tarjeta de persona: foto, nombre, cargo, empresa, rubro e intereses. */
export function UserCard({ user, children, actions }: Props) {
  return (
    <Card style={{ height: '100%' }} actions={actions}>
      <Flex gap={12} align="center" style={{ marginBottom: 12 }}>
        <UserAvatar name={user.name} avatarUrl={user.avatarUrl} size={48} />
        <div style={{ minWidth: 0 }}>
          <Typography.Text strong ellipsis style={{ display: 'block' }}>
            {user.name}
          </Typography.Text>
          <Typography.Text type="secondary" ellipsis style={{ display: 'block' }}>
            {[user.position, user.company].filter(Boolean).join(' · ') || 'Sin datos laborales'}
          </Typography.Text>
        </div>
      </Flex>
      <Space size={[4, 4]} wrap style={{ marginBottom: children ? 12 : 0 }}>
        {user.industry && <Tag color="geekblue">{user.industry}</Tag>}
        {user.interests.map((interest) => (
          <Tag key={interest}>{interest}</Tag>
        ))}
      </Space>
      {children}
    </Card>
  );
}
