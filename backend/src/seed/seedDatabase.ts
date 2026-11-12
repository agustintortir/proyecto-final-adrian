import bcrypt from 'bcryptjs';
import type { Types } from 'mongoose';
import { AgendaItem, Connection, Event, Message, Registration, User } from '../models';
import type { EventStatus, EventType, UserRole } from '../constants/catalogs';

/**
 * MIGRACIÓN INICIAL / SEED: carga datos de demostración.
 *
 * - Idempotente: si ya hay datos (existe la cuenta organizador@demo.com) NO duplica nada.
 * - Con reset: true (npm run seed:reset) borra todo y lo vuelve a crear.
 * - Las fechas se calculan relativas a HOY, así la demo nunca queda con eventos vencidos.
 */

export const DEMO_PASSWORD = 'Demo1234!';
export const DEMO_ORGANIZER_EMAIL = 'organizador@demo.com';
export const DEMO_PARTICIPANT_EMAIL = 'participante@demo.com';

/** Fecha = hoy + N días, a la hora indicada (hora local de la máquina que corre el seed). */
function dayAt(daysFromToday: number, hour: number, minute = 0): Date {
  const date = new Date();
  date.setDate(date.getDate() + daysFromToday);
  date.setHours(hour, minute, 0, 0);
  return date;
}

// ---------------------------------------------------------------------------
// Datos
// ---------------------------------------------------------------------------

interface SeedUser {
  key: string;
  name: string;
  email: string;
  role: UserRole;
  company: string;
  position: string;
  industry?: string;
  interests: string[];
  bio: string;
}

const USERS: SeedUser[] = [
  // Organizadores
  {
    key: 'org1',
    name: 'Martín Rodríguez',
    email: DEMO_ORGANIZER_EMAIL,
    role: 'organizer',
    company: 'Cámara de Comercio Digital',
    position: 'Director de Eventos',
    industry: 'Consultoría',
    interests: [],
    bio: 'Organizo encuentros de negocios para pymes desde 2015.',
  },
  {
    key: 'org2',
    name: 'Carolina Gómez',
    email: 'organizadora2@demo.com',
    role: 'organizer',
    company: 'Expo Negocios SRL',
    position: 'Gerente de Programación',
    industry: 'Marketing',
    interests: [],
    bio: 'Productora de ferias y rondas de negocios.',
  },
  // Participantes
  {
    key: 'lucia',
    name: 'Lucía Fernández',
    email: DEMO_PARTICIPANT_EMAIL,
    role: 'participant',
    company: 'TechNova',
    position: 'CTO',
    industry: 'Tecnología',
    interests: ['IA', 'Startups', 'Innovación', 'Ciberseguridad'],
    bio: 'Lidero el equipo de tecnología de una startup de software B2B.',
  },
  {
    key: 'juan',
    name: 'Juan Pérez',
    email: 'juan.perez@demo.com',
    role: 'participant',
    company: 'DataSur',
    position: 'Analista de Datos',
    industry: 'Tecnología',
    interests: ['IA', 'Transformación digital', 'Startups'],
    bio: 'Ciencia de datos aplicada a retail y logística.',
  },
  {
    key: 'sofia',
    name: 'Sofía Martínez',
    email: 'sofia.martinez@demo.com',
    role: 'participant',
    company: 'FinPlus',
    position: 'Gerente Comercial',
    industry: 'Finanzas',
    interests: ['Fintech', 'Inversión', 'Ventas B2B'],
    bio: 'Soluciones de pago para pymes.',
  },
  {
    key: 'diego',
    name: 'Diego López',
    email: 'diego.lopez@demo.com',
    role: 'participant',
    company: 'AgroExport SA',
    position: 'Gerente de Exportaciones',
    industry: 'Agro',
    interests: ['Exportación', 'Sustentabilidad', 'Logística y supply chain'],
    bio: 'Exportamos legumbres a 12 países.',
  },
  {
    key: 'valentina',
    name: 'Valentina García',
    email: 'valentina.garcia@demo.com',
    role: 'participant',
    company: 'ShopYa',
    position: 'Head of E-commerce',
    industry: 'Retail',
    interests: ['E-commerce', 'Marketing digital', 'IA'],
    bio: 'Escalando ventas online en Latinoamérica.',
  },
  {
    key: 'martina',
    name: 'Martina Sánchez',
    email: 'martina.sanchez@demo.com',
    role: 'participant',
    company: 'SaludRed',
    position: 'Directora de Innovación',
    industry: 'Salud',
    interests: ['Innovación', 'IA', 'Transformación digital'],
    bio: 'Telemedicina e historia clínica digital.',
  },
  {
    key: 'tomas',
    name: 'Tomás Romero',
    email: 'tomas.romero@demo.com',
    role: 'participant',
    company: 'LogiTrans',
    position: 'COO',
    industry: 'Logística',
    interests: ['Logística y supply chain', 'Exportación', 'Innovación'],
    bio: 'Transporte de cargas y última milla.',
  },
  {
    key: 'camila',
    name: 'Camila Torres',
    email: 'camila.torres@demo.com',
    role: 'participant',
    company: 'Brandly',
    position: 'Directora de Marketing',
    industry: 'Marketing',
    interests: ['Marketing digital', 'Startups', 'E-commerce'],
    bio: 'Agencia de growth marketing.',
  },
  {
    key: 'nicolas',
    name: 'Nicolás Díaz',
    email: 'nicolas.diaz@demo.com',
    role: 'participant',
    company: 'SecureIT',
    position: 'Consultor de Ciberseguridad',
    industry: 'Tecnología',
    interests: ['Ciberseguridad', 'IA', 'Liderazgo'],
    bio: 'Auditorías de seguridad y respuesta a incidentes.',
  },
  {
    key: 'florencia',
    name: 'Florencia Ruiz',
    email: 'florencia.ruiz@demo.com',
    role: 'participant',
    company: 'Capital Semilla',
    position: 'Analista de Inversiones',
    industry: 'Finanzas',
    interests: ['Inversión', 'Startups', 'Fintech'],
    bio: 'Invertimos en startups en etapa temprana.',
  },
  {
    key: 'agustin',
    name: 'Agustín Morales',
    email: 'agustin.morales@demo.com',
    role: 'participant',
    company: 'EcoEnergía',
    position: 'Gerente de Proyectos',
    industry: 'Energía',
    interests: ['Sustentabilidad', 'Innovación', 'Inversión'],
    bio: 'Proyectos de energía solar para industrias.',
  },
  {
    key: 'paula',
    name: 'Paula Herrera',
    email: 'paula.herrera@demo.com',
    role: 'participant',
    company: 'TalentHub',
    position: 'Gerente de RRHH',
    industry: 'Consultoría',
    interests: ['RRHH', 'Liderazgo', 'Transformación digital'],
    bio: 'Selección y desarrollo de talento tech.',
  },
];

interface SeedAgenda {
  title: string;
  speaker: string;
  room: string;
  description: string;
  start: [number, number];
  end: [number, number];
}

interface SeedEvent {
  key: string;
  organizer: string;
  title: string;
  type: EventType;
  description: string;
  location: string;
  isOnline: boolean;
  day: number; // días desde hoy (negativo = pasado)
  start: [number, number];
  end: [number, number];
  capacity: number;
  status: EventStatus;
  tags: string[];
  agenda: SeedAgenda[];
}

const EVENTS: SeedEvent[] = [
  {
    key: 'expo',
    organizer: 'org1',
    title: 'Expo Pyme 2026',
    type: 'fair',
    description:
      'La feria anual de pequeñas y medianas empresas: stands, charlas de financiamiento, exportación y transformación digital, y espacios de networking.',
    location: 'Centro de Convenciones Buenos Aires',
    isOnline: false,
    day: 7,
    start: [9, 0],
    end: [18, 0],
    capacity: 200,
    status: 'published',
    tags: ['Pymes', 'Innovación', 'Exportación'],
    agenda: [
      {
        title: 'Acreditación y bienvenida',
        speaker: 'Martín Rodríguez',
        room: 'Hall central',
        description: 'Entrega de credenciales y café.',
        start: [9, 0],
        end: [9, 30],
      },
      {
        title: 'Financiamiento para pymes',
        speaker: 'Laura Benítez (Banco Nación)',
        room: 'Auditorio A',
        description: 'Líneas de crédito y herramientas de financiamiento disponibles.',
        start: [9, 30],
        end: [10, 30],
      },
      {
        title: 'Cómo exportar por primera vez',
        speaker: 'Ricardo Sosa (Agencia de Comercio Exterior)',
        room: 'Auditorio A',
        description: 'Paso a paso para dar el primer paso exportador.',
        start: [11, 0],
        end: [12, 0],
      },
      {
        title: 'Networking libre',
        speaker: '',
        room: 'Patio de stands',
        description: 'Espacio para conocer a otros participantes.',
        start: [12, 0],
        end: [13, 30],
      },
      {
        title: 'Transformación digital en pymes',
        speaker: 'Ana Quiroga (Consultora)',
        room: 'Auditorio B',
        description: 'Casos reales de digitalización con bajo presupuesto.',
        start: [14, 0],
        end: [15, 0],
      },
      {
        title: 'Panel: casos de éxito',
        speaker: 'Varios',
        room: 'Auditorio A',
        description: 'Emprendedores cuentan cómo crecieron.',
        start: [16, 0],
        end: [17, 30],
      },
    ],
  },
  {
    key: 'ia',
    organizer: 'org1',
    title: 'IA aplicada a los negocios',
    type: 'talk',
    description:
      'Charla práctica sobre cómo aplicar inteligencia artificial en ventas, atención al cliente y operaciones, con ejemplos concretos y herramientas accesibles.',
    location: 'Auditorio TechHub, Palermo',
    isOnline: false,
    day: 3,
    start: [18, 0],
    end: [21, 0],
    capacity: 80,
    status: 'published',
    tags: ['IA', 'Innovación', 'Transformación digital'],
    agenda: [
      {
        title: 'Introducción: qué es (y qué no es) la IA',
        speaker: 'Dra. Paula Méndez',
        room: 'Sala principal',
        description: 'Conceptos básicos sin tecnicismos.',
        start: [18, 0],
        end: [18, 45],
      },
      {
        title: 'IA en ventas y atención al cliente',
        speaker: 'Federico Ibarra (CRM Latam)',
        room: 'Sala principal',
        description: 'Chatbots, scoring de leads y automatización.',
        start: [18, 45],
        end: [19, 30],
      },
      {
        title: 'Pausa y networking',
        speaker: '',
        room: 'Foyer',
        description: 'Café y conversación.',
        start: [19, 30],
        end: [20, 0],
      },
      {
        title: 'Taller: tu primer caso de uso',
        speaker: 'Dra. Paula Méndez',
        room: 'Sala principal',
        description: 'Ejercicio guiado en grupos.',
        start: [20, 0],
        end: [21, 0],
      },
    ],
  },
  {
    key: 'agro',
    organizer: 'org2',
    title: 'Ronda de Negocios: Agroexportación',
    type: 'business_round',
    description:
      'Ronda de negocios con reuniones agendadas entre productores, exportadores, operadores logísticos y compradores internacionales.',
    location: 'Bolsa de Comercio de Rosario',
    isOnline: false,
    day: 14,
    start: [10, 0],
    end: [17, 0],
    capacity: 40,
    status: 'published',
    tags: ['Exportación', 'Agro', 'Logística'],
    agenda: [
      {
        title: 'Apertura y reglas de la ronda',
        speaker: 'Carolina Gómez',
        room: 'Salón Rosario',
        description: 'Cómo funcionan las reuniones de 20 minutos.',
        start: [10, 0],
        end: [10, 30],
      },
      {
        title: 'Primer bloque de reuniones',
        speaker: '',
        room: 'Mesas 1 a 20',
        description: 'Reuniones uno a uno agendadas.',
        start: [10, 30],
        end: [13, 0],
      },
      {
        title: 'Almuerzo',
        speaker: '',
        room: 'Comedor',
        description: '',
        start: [13, 0],
        end: [14, 0],
      },
      {
        title: 'Segundo bloque de reuniones',
        speaker: '',
        room: 'Mesas 1 a 20',
        description: 'Reuniones uno a uno agendadas.',
        start: [14, 0],
        end: [17, 0],
      },
    ],
  },
  {
    key: 'fintech',
    organizer: 'org2',
    title: 'Fintech Day',
    type: 'talk',
    description:
      'Jornada online sobre pagos digitales, inversión en startups financieras y regulación. Ideal para emprendedores e inversores.',
    location: 'Online (link por email)',
    isOnline: true,
    day: 21,
    start: [15, 0],
    end: [19, 0],
    capacity: 150,
    status: 'published',
    tags: ['Fintech', 'Inversión', 'Startups'],
    agenda: [
      {
        title: 'El estado de las fintech en la región',
        speaker: 'Sergio Paz (Cámara Fintech)',
        room: 'Streaming',
        description: 'Datos y tendencias.',
        start: [15, 0],
        end: [16, 0],
      },
      {
        title: 'Cómo invierten los fondos de capital semilla',
        speaker: 'Marina Ortiz (VC)',
        room: 'Streaming',
        description: 'Qué miran los inversores.',
        start: [16, 15],
        end: [17, 15],
      },
      {
        title: 'Regulación y compliance para fintech',
        speaker: 'Estudio Jurídico Vidal',
        room: 'Streaming',
        description: 'Lo que tenés que saber antes de lanzar.',
        start: [17, 30],
        end: [19, 0],
      },
    ],
  },
  {
    key: 'sustentabilidad',
    organizer: 'org1',
    title: 'Encuentro de Sustentabilidad Empresarial',
    type: 'fair',
    description:
      'Feria con proveedores de energía renovable, economía circular y certificaciones ambientales.',
    location: 'Usina del Arte, CABA',
    isOnline: false,
    day: -30,
    start: [10, 0],
    end: [16, 0],
    capacity: 100,
    status: 'finished',
    tags: ['Sustentabilidad', 'Energía'],
    agenda: [
      {
        title: 'Energía solar para industrias',
        speaker: 'Ing. Pablo Ferrari',
        room: 'Sala 1',
        description: '',
        start: [10, 0],
        end: [11, 0],
      },
      {
        title: 'Economía circular en la práctica',
        speaker: 'Lic. Sandra Ruiz',
        room: 'Sala 1',
        description: '',
        start: [11, 30],
        end: [12, 30],
      },
      {
        title: 'Certificaciones ambientales',
        speaker: 'IRAM',
        room: 'Sala 2',
        description: '',
        start: [14, 0],
        end: [15, 30],
      },
    ],
  },
  {
    key: 'afteroffice',
    organizer: 'org1',
    title: 'After Office de Networking',
    type: 'business_round',
    description:
      'Encuentro informal para hacer contactos después del trabajo. (Borrador: todavía no está publicado.)',
    location: 'Terraza Puerto Madero',
    isOnline: false,
    day: 35,
    start: [19, 0],
    end: [22, 0],
    capacity: 60,
    status: 'draft',
    tags: ['Networking'],
    agenda: [
      {
        title: 'Recepción',
        speaker: '',
        room: 'Terraza',
        description: '',
        start: [19, 0],
        end: [19, 30],
      },
      {
        title: 'Speed networking',
        speaker: 'Martín Rodríguez',
        room: 'Terraza',
        description: 'Rondas de 5 minutos.',
        start: [19, 30],
        end: [21, 0],
      },
      {
        title: 'Cierre',
        speaker: '',
        room: 'Terraza',
        description: '',
        start: [21, 0],
        end: [22, 0],
      },
    ],
  },
];

/** Inscripciones: participante -> eventos. */
const REGISTRATIONS: Record<string, string[]> = {
  lucia: ['expo', 'ia', 'fintech', 'sustentabilidad'],
  juan: ['expo', 'ia', 'sustentabilidad'],
  sofia: ['expo', 'fintech'],
  diego: ['expo', 'agro'],
  valentina: ['ia', 'fintech'],
  martina: ['expo', 'ia'],
  tomas: ['agro'],
  camila: ['expo', 'ia'],
  nicolas: ['ia', 'fintech'],
  florencia: ['fintech', 'expo'],
  agustin: ['sustentabilidad', 'agro'],
  paula: ['expo'],
};

interface SeedConnection {
  from: string;
  to: string;
  status: 'pending' | 'accepted' | 'rejected';
  message: string;
  event?: string;
  messages?: { from: string; content: string; read: boolean }[];
}

const CONNECTIONS: SeedConnection[] = [
  {
    from: 'juan',
    to: 'lucia',
    status: 'accepted',
    event: 'ia',
    message: '¡Hola Lucía! Vi que vamos a la charla de IA, me gustaría conectar.',
    messages: [
      {
        from: 'juan',
        content: '¡Hola Lucía! Gracias por aceptar. ¿Están usando IA en TechNova?',
        read: true,
      },
      {
        from: 'lucia',
        content: '¡Hola Juan! Sí, para clasificar tickets de soporte. ¿Vos?',
        read: true,
      },
      {
        from: 'juan',
        content: 'Nosotros para predicción de demanda. ¿Tomamos un café después de la charla?',
        read: false,
      },
    ],
  },
  {
    from: 'lucia',
    to: 'sofia',
    status: 'accepted',
    event: 'fintech',
    message: 'Hola Sofía, me interesa conocer soluciones de pago para nuestros clientes.',
    messages: [
      { from: 'lucia', content: 'Hola Sofía, ¿tienen API para integrar cobros?', read: true },
      {
        from: 'sofia',
        content: '¡Sí! Te paso la documentación. Charlamos en el Fintech Day.',
        read: true,
      },
    ],
  },
  {
    from: 'martina',
    to: 'lucia',
    status: 'pending',
    event: 'expo',
    message: 'Hola Lucía, me interesa lo que hacen con IA. ¿Podemos conectar?',
  },
  {
    from: 'lucia',
    to: 'valentina',
    status: 'pending',
    message: 'Hola Valentina, me gustaría conversar sobre e-commerce e IA.',
  },
  {
    from: 'sofia',
    to: 'florencia',
    status: 'accepted',
    event: 'fintech',
    message: 'Hola Florencia, ¡conectemos!',
    messages: [{ from: 'sofia', content: '¿Están mirando startups de pagos?', read: false }],
  },
  {
    from: 'diego',
    to: 'tomas',
    status: 'accepted',
    event: 'agro',
    message: 'Necesito logística para exportar.',
  },
  {
    from: 'camila',
    to: 'valentina',
    status: 'pending',
    message: 'Hola, trabajo en growth marketing para e-commerce.',
  },
  {
    from: 'paula',
    to: 'juan',
    status: 'rejected',
    message: 'Hola Juan, estoy buscando perfiles de datos.',
  },
];

// ---------------------------------------------------------------------------
// Ejecución
// ---------------------------------------------------------------------------

export interface SeedResult {
  created: boolean;
  counts: Record<string, number>;
}

export async function seedDatabase({
  reset = false,
}: { reset?: boolean } = {}): Promise<SeedResult> {
  if (reset) {
    await Promise.all([
      User.deleteMany({}),
      Event.deleteMany({}),
      AgendaItem.deleteMany({}),
      Registration.deleteMany({}),
      Connection.deleteMany({}),
      Message.deleteMany({}),
    ]);
  } else if (await User.exists({ email: DEMO_ORGANIZER_EMAIL })) {
    // Ya hay datos: no duplicamos nada (idempotencia)
    return { created: false, counts: {} };
  }

  // Aseguramos que existan los índices (ej: únicos) antes de insertar
  await Promise.all([
    User.init(),
    Event.init(),
    AgendaItem.init(),
    Registration.init(),
    Connection.init(),
    Message.init(),
  ]);

  // 1) Usuarios (todos con la misma contraseña de demo)
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const userIds = new Map<string, Types.ObjectId>();
  for (const { key, ...data } of USERS) {
    const user = await User.create({ ...data, passwordHash });
    userIds.set(key, user._id);
  }
  const userId = (key: string) => userIds.get(key) as Types.ObjectId;

  // 2) Eventos + agenda
  const eventIds = new Map<string, Types.ObjectId>();
  let agendaCount = 0;
  for (const seed of EVENTS) {
    const event = await Event.create({
      title: seed.title,
      type: seed.type,
      description: seed.description,
      location: seed.location,
      isOnline: seed.isOnline,
      startDate: dayAt(seed.day, ...seed.start),
      endDate: dayAt(seed.day, ...seed.end),
      capacity: seed.capacity,
      status: seed.status,
      tags: seed.tags,
      organizer: userId(seed.organizer),
    });
    eventIds.set(seed.key, event._id);

    await AgendaItem.insertMany(
      seed.agenda.map((item) => ({
        event: event._id,
        title: item.title,
        speaker: item.speaker,
        room: item.room,
        description: item.description,
        startTime: dayAt(seed.day, ...item.start),
        endTime: dayAt(seed.day, ...item.end),
      })),
    );
    agendaCount += seed.agenda.length;
  }
  const eventId = (key: string) => eventIds.get(key) as Types.ObjectId;

  // 3) Inscripciones
  const registrations = Object.entries(REGISTRATIONS).flatMap(([userKey, eventKeys]) =>
    eventKeys.map((eventKey, index) => ({
      user: userId(userKey),
      event: eventId(eventKey),
      status: 'confirmed' as const,
      registeredAt: dayAt(-10 + index, 12),
    })),
  );
  await Registration.insertMany(registrations);

  // 4) Conexiones y mensajes
  let messageCount = 0;
  for (const seed of CONNECTIONS) {
    const connection = await Connection.create({
      requester: userId(seed.from),
      recipient: userId(seed.to),
      status: seed.status,
      message: seed.message,
      event: seed.event ? eventId(seed.event) : null,
      respondedAt: seed.status === 'pending' ? null : new Date(),
    });

    for (const message of seed.messages ?? []) {
      // Creación secuencial: respeta el orden cronológico de la conversación
      await Message.create({
        connection: connection._id,
        sender: userId(message.from),
        content: message.content,
        readAt: message.read ? new Date() : null,
      });
      messageCount += 1;
    }
  }

  return {
    created: true,
    counts: {
      usuarios: USERS.length,
      eventos: EVENTS.length,
      sesionesDeAgenda: agendaCount,
      inscripciones: registrations.length,
      conexiones: CONNECTIONS.length,
      mensajes: messageCount,
    },
  };
}

/** Credenciales para mostrar al final del seed y en la documentación. */
export const DEMO_CREDENTIALS = USERS.map((user) => ({
  rol: user.role === 'organizer' ? 'Organizador' : 'Participante',
  nombre: user.name,
  email: user.email,
  password: DEMO_PASSWORD,
}));
