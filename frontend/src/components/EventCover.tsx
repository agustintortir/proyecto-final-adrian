import { CalendarOutlined, ShopOutlined, TeamOutlined } from '@ant-design/icons';
import type { EventType } from '../types';

const GRADIENTS: Record<EventType, string> = {
  talk: 'linear-gradient(135deg, #2f54eb 0%, #69b1ff 100%)',
  fair: 'linear-gradient(135deg, #722ed1 0%, #b37feb 100%)',
  business_round: 'linear-gradient(135deg, #d48806 0%, #ffd666 100%)',
};

const ICONS: Record<EventType, JSX.Element> = {
  talk: <CalendarOutlined />,
  fair: <ShopOutlined />,
  business_round: <TeamOutlined />,
};

interface Props {
  type: EventType;
  coverImageUrl?: string;
  title: string;
  height?: number;
}

/** Portada del evento: la imagen subida o, si no tiene, un degradado según el tipo. */
export function EventCover({ type, coverImageUrl, title, height = 160 }: Props) {
  if (coverImageUrl) {
    return (
      <img
        src={coverImageUrl}
        alt={title}
        style={{ width: '100%', height, objectFit: 'cover', display: 'block' }}
      />
    );
  }
  return (
    <div
      style={{
        height,
        background: GRADIENTS[type],
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'rgba(255,255,255,0.9)',
        fontSize: height / 3,
      }}
    >
      {ICONS[type]}
    </div>
  );
}
