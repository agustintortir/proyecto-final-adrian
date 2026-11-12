import { Avatar } from 'antd';
import type { AvatarProps } from 'antd';
import { initials } from '../utils/format';

interface Props {
  name: string;
  avatarUrl?: string;
  size?: AvatarProps['size'];
}

/** Avatar con la foto del usuario o, si no tiene, sus iniciales. */
export function UserAvatar({ name, avatarUrl, size = 'default' }: Props) {
  return (
    <Avatar
      src={avatarUrl || undefined}
      size={size}
      style={{ backgroundColor: '#2f54eb', flexShrink: 0 }}
    >
      {initials(name)}
    </Avatar>
  );
}
