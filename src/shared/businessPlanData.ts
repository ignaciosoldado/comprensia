export interface ProspectRecord {
  name: string;
  email: string;
  segment: string;
  candidateTask: string;
  status: 'Prospecto identificado (sin envío)' | 'Interlocutor experto (sin acuerdo)';
}

export interface BusinessPlanScenario {
  name: string;
  basicOrders: number;
  extendedOrders: number;
  revenueEur: number;
  incrementalResultEur: number;
  fullFixedResultEur: number;
}

export const EOI_DEMODAY_INFO = {
  eventTitle: 'DEMODAY Coworking MEDIA & ENTERTAINMENT · EOI Málaga XV Edición',
  dateLabel: 'Miércoles 12 de febrero · 10:00 – 14:00',
  venue: 'Polo Digital Málaga, Avda. Sor Teresa Prat, 15',
  startupsCount: 20,
  votingInfo: 'Evaluación de jurado profesional y votación del público al mejor pitch.',
  promoterSite: 'ignaciosoldado.eu',
  agenda: [
    { time: '09:30', title: 'Recepción de asistentes' },
    { time: '10:00', title: 'Bienvenida institucional' },
    {
      time: '10:15',
      title: 'Primera ronda de pitches',
      startups: [
        'Paranoid Delusion – Ivan Gonzalez',
        'Closed Room – Alejandro Antelo',
        'Marian Custom Art – Marian Goñalons',
        'Españoloco – Cristina Huesca',
        'Gamifica.eu – Ginés Montero',
        'Meigas – Xavier Arpa',
        'El Podcast de Andy – Andy Schramm',
      ],
    },
    { time: '10:50', title: 'Charla especial' },
    {
      time: '11:10',
      title: 'Segunda ronda de pitches',
      startups: [
        'Las Futbolistas – Dionisio Moreno',
        '15 Segundos – Julio Cesar Andino',
        'Mauoki – Marcial Rodrigo',
        'Skullpture – Isaac Pérez',
        'Merge with Darkness – Eryk Wiktorek',
        'HSoundz – Aaron Muñoz',
        'The Lobby – Marcelo Blázquez',
      ],
    },
    { time: '11:45', title: 'Networking + Showroom' },
    { time: '13:30', title: 'Entrega de premios y menciones especiales' },
    { time: '14:00', title: 'Clausura del evento' },
  ],
};

export const MEMORIA_5_SUMMARY = {
  brand: 'Comprensia',
  tagline: 'El derecho a comprender',
  promoter: 'Ignacio Soldado',
  city: 'Málaga, España',
  documentDate: '11 de diciembre de 2026 (Memoria Empresarial Integral 5.0)',
  stage: 'Validación precomercial (0 clientes de pago, 0 pilotos aceptados todavía)',
  valueProposition:
    'Comprensia ayuda a organizaciones a detectar qué impide a sus públicos entender la información digital y qué deben cambiar primero, combinando diagnóstico lingüístico, comprobaciones técnicas acotadas y revisión humana.',
  pricingOffers: [
    {
      id: 'pilot',
      name: 'Piloto de validación',
      audience: 'Hasta 5 organizaciones sociales (Málaga / Andalucía)',
      priceLabel: '0 € (cupo limitado)',
      scope: '1 página pública · hasta 30 min análisis inicial · informe 1–2 páginas · entrevista breve de feedback (5–10 min).',
      status: 'Disponible para solicitud (sin compromiso de compra)',
    },
    {
      id: 'basic',
      name: 'Diagnóstico de 1 página',
      audience: 'Entidades con información crítica (trámites, citas, ayudas)',
      priceLabel: '49 € (sin IVA · pendiente de validación)',
      scope: '1 URL pública y 1 tarea delimitada · informe 1–2 páginas con 3–5 hallazgos priorizados, ejemplo editorial y 1 aclaración.',
      status: 'Tarifa de prueba no validada comercialmente',
    },
    {
      id: 'extended',
      name: 'Informe ampliado (hasta 3 páginas)',
      audience: 'Coordinación de programas, comunicación y proveedores web',
      priceLabel: '149 € (sin IVA · pendiente de validación)',
      scope: 'Hasta 3 páginas o tareas · comparativa · hasta 3 ejemplos de mejora · reunión breve (20 min) y 1 revisión.',
      status: 'Tarifa de prueba no validada comercialmente',
    },
  ],
  saasHypotheses: [
    { name: 'Free', price: '0 €', notes: 'Diagnóstico limitado de 1 página, análisis de texto y laboratorio de lectura.' },
    { name: 'Professional', price: '29 €/mes [HIPÓTESIS]', notes: 'Auditorías ampliadas, editor de lenguaje claro y proyectos guardados.' },
    { name: 'Business', price: '59 €/mes [HIPÓTESIS]', notes: 'Multiproyecto, historial e informes E/S/G y gobernanza.' },
    { name: 'Agency', price: '99 €/mes [HIPÓTESIS]', notes: 'Espacios para múltiples clientes e informes listos para entrega.' },
  ],
  prospects: [
    {
      name: 'Arrabal-AID',
      email: 'arrabal@arrabalempleo.org',
      segment: 'Inclusión y empleo',
      candidateTask: 'Identificar requisitos y solicitar programas (/inclusion)',
      status: 'Prospecto identificado (sin envío)',
    },
    {
      name: 'ASPROMANIS',
      email: 'aspromanis@aspromanis.org',
      segment: 'Discapacidad intelectual',
      candidateTask: 'Apoyos, actividades y revisión metodológica',
      status: 'Prospecto identificado (sin envío)',
    },
    {
      name: 'Down Málaga',
      email: 'downmalaga@downmalaga.com',
      segment: 'Discapacidad intelectual y familias',
      candidateTask: 'Comunicación de programas y apoyos familiares',
      status: 'Prospecto identificado (sin envío)',
    },
    {
      name: 'AMAPPACE',
      email: 'info@amappace.es',
      segment: 'Parálisis cerebral',
      candidateTask: 'Servicios y atención para familias y personas usuarias',
      status: 'Prospecto identificado (sin envío)',
    },
    {
      name: 'Impulsa Igualdad Málaga',
      email: 'info@malaga.impulsaigualdad.org',
      segment: 'Accesibilidad y derechos',
      candidateTask: 'Área de proyectos y prescripción experta',
      status: 'Prospecto identificado (sin envío)',
    },
    {
      name: 'AFA Málaga',
      email: 'alzheimer@afamalaga.org',
      segment: 'Sociosanitario / demencias',
      candidateTask: 'Información de servicios para familias',
      status: 'Prospecto identificado (sin envío)',
    },
    {
      name: 'ASPAYM Málaga',
      email: 'info@aspaymmalaga.com',
      segment: 'Discapacidad física',
      candidateTask: 'Recursos y apoyos (correo por verificar)',
      status: 'Prospecto identificado (sin envío)',
    },
    {
      name: 'Contigo Somos Visibles',
      email: 'info@contigosomosvisibles.es',
      segment: 'Inclusión social',
      candidateTask: 'Confirmar actividad y contacto',
      status: 'Prospecto identificado (sin envío)',
    },
    {
      name: 'Fundación Tutelar ASPROMANIS',
      email: 'contacto@fundaciontutelaraspromanis.org',
      segment: 'Apoyos jurídicos y derechos',
      candidateTask: 'Claridad en información sobre apoyos',
      status: 'Prospecto identificado (sin envío)',
    },
    {
      name: 'Fundación ONCE',
      email: 'fundaciononce@fundaciononce.es',
      segment: 'Interlocutor experto',
      candidateTask: 'Orientación metodológica (no cliente ni aval)',
      status: 'Interlocutor experto (sin acuerdo)',
    },
    {
      name: 'APROINLA / FácilMente',
      email: 'aproinla@gmail.com',
      segment: 'Especialista accesibilidad cognitiva',
      candidateTask: 'Complementariedad y derivación de Lectura Fácil',
      status: 'Interlocutor experto (sin acuerdo)',
    },
  ] as ProspectRecord[],
  scenarios2027: [
    { name: 'Prudente', basicOrders: 6, extendedOrders: 2, revenueEur: 592, incrementalResultEur: -20, fullFixedResultEur: -3920 },
    { name: 'Base', basicOrders: 17, extendedOrders: 6, revenueEur: 1727, incrementalResultEur: 518, fullFixedResultEur: -3382 },
    { name: 'Alto', basicOrders: 42, extendedOrders: 18, revenueEur: 4740, incrementalResultEur: 1956, fullFixedResultEur: -1944 },
  ] as BusinessPlanScenario[],
  goal90Days: {
    contactsTarget: 30,
    conversationsTarget: 10,
    pilotsMax: 5,
    paidOrdersThreshold: 3,
    preEventBudgetCapEur: 25,
    domainRenewalCapEur: 15,
  },
  evidenceBoard: {
    paidCustomers: 0,
    acceptedPilots: 0,
    completedInterviews: 0,
    userTestsCompleted: 0,
    preparedProspectDrafts: 11,
    verifiedLegalReferences: 15,
  },
};
