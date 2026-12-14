import { calculateComprensiaIndex } from './scoring';
import type { Audit, AuditFinding, ComprensiaMetric } from './types';

export interface DemoPageState {
  id: 'fictional-org' | 'cp-demo-001';
  label: string;
  organisationName: string;
  disclaimer: string;
  before: {
    heading: string;
    subHeading: string;
    heroParagraph: string;
    actionLinkText: string;
    formLabelMissing: boolean;
    formPlaceholder: string;
    imageAltMissing: boolean;
    cancellationClause: string;
    hasContinuousAnimation: boolean;
    contrastColors: { fg: string; bg: string; ratio: number };
    fontSizePx: number;
    transferBytes: number;
    audit: Audit;
  };
  after: {
    heading: string;
    subHeading: string;
    heroParagraph: string;
    actionLinkText: string;
    formLabel: string;
    imageAlt: string;
    cancellationClause: string;
    hasContinuousAnimation: false;
    contrastColors: { fg: string; bg: string; ratio: number };
    fontSizePx: number;
    transferBytes: number;
    audit: Audit;
  };
}

function buildFictionalBeforeAudit(): Audit {
  const now = '2026-12-11T18:00:00.000Z';
  const findings: AuditFinding[] = [
    {
      id: 'demo-f1',
      auditId: 'demo-fixture-before',
      source: 'claritas-rule',
      classification: 'deterministic-automated',
      category: 'perceivable',
      title: 'Contraste insuficiente en texto principal (2,53:1 frente a 4,5:1 mínimo)',
      description: 'El texto #8592A1 sobre fondo #F1F5F9 dificulta la lectura en pantallas y entornos con baja visión.',
      severity: 'serious',
      confidence: 'high',
      verification: 'automated',
      standardReferences: ['wcag-2-2'],
      selector: '.demo-hero-copy',
      recommendation: 'Usar azul marino #0F2D4A sobre marfil #F8F7F2 (ratio 12,8:1).',
      effort: 'low',
      status: 'open',
      createdAt: now,
    },
    {
      id: 'demo-f2',
      auditId: 'demo-fixture-before',
      source: 'axe',
      classification: 'deterministic-automated',
      category: 'operable',
      title: 'Campo de correo sin etiqueta <label> asociada y enlace ambiguo «Pulsa aquí»',
      description: 'Los lectores de pantalla no identifican el propósito del campo ni del enlace fuera de contexto.',
      severity: 'critical',
      confidence: 'high',
      verification: 'automated',
      standardReferences: ['wcag-2-2', 'en-301-549'],
      selector: 'input[type="email"], a.vague-cta',
      recommendation: 'Asociar <label for="email"> y usar texto descriptivo («Consultar requisitos de la ayuda»).',
      effort: 'low',
      status: 'open',
      createdAt: now,
    },
    {
      id: 'demo-f3',
      auditId: 'demo-fixture-before',
      source: 'claritas-rule',
      classification: 'deterministic-automated',
      category: 'language',
      title: 'Barrera lingüística: perífrasis administrativa y sin pasos claros (31 palabras en una frase)',
      description: '«La cumplimentación de la presente solicitud estará supeditada a la acreditación fehaciente...» oculta qué hay que hacer.',
      severity: 'serious',
      confidence: 'high',
      verification: 'assisted',
      standardReferences: ['iso-24495-1', 'rd-707-2026', 'w3c-coga'],
      recommendation: 'Reescribir en lenguaje claro conservando invariantes y requisitos jurídicos.',
      effort: 'low',
      status: 'open',
      createdAt: now,
    },
    {
      id: 'demo-f4',
      auditId: 'demo-fixture-before',
      source: 'claritas-rule',
      classification: 'measured',
      category: 'sustainability',
      title: 'Peso excesivo por recurso gráfico sin optimizar (1.480 KB en una sola página)',
      description: 'Un recurso decorativo de gran tamaño multiplica la transferencia de datos en cada visita móvil.',
      severity: 'moderate',
      confidence: 'high',
      verification: 'automated',
      standardReferences: ['w3c-wsg'],
      recommendation: 'Sustituir o comprimir recursos no esenciales para reducir la transferencia en >85%.',
      effort: 'low',
      status: 'open',
      createdAt: now,
    },
    {
      id: 'demo-f5',
      auditId: 'demo-fixture-before',
      source: 'claritas-rule',
      classification: 'pending-human-review',
      category: 'governance',
      title: 'Posible riesgo de transparencia en condiciones de baja («preaviso indeterminado en horario presencial»)',
      description: 'La cláusula de cancelación es más opaca que el botón de alta; requiere revisión humana de transparencia.',
      severity: 'serious',
      confidence: 'medium',
      verification: 'manual-required',
      standardReferences: ['gdpr-2016-679', 'iso-24495-2'],
      recommendation: 'Explicar plazo exacto, canal digital equivalente para darse de baja y fecha de efecto.',
      effort: 'low',
      status: 'needs-review',
      createdAt: now,
    },
  ];

  const metrics: ComprensiaMetric[] = [
    {
      id: 'm-e-bytes',
      dimension: 'E',
      name: 'Peso de página transferido',
      description: 'Total de bytes transferidos en la carga del fixture',
      value: 1480,
      unit: 'KB',
      normalizedScore: 28,
      weight: 1,
      evidenceCoverage: 85,
      confidence: 'high',
      source: 'measured',
      methodologyVersion: 'comprensia-index-v1.0-experimental',
    },
    {
      id: 'm-s-a11y',
      dimension: 'S',
      name: 'Reglas automáticas de accesibilidad y claridad',
      description: 'Contraste, etiquetas, jerarquía y legibilidad estructural',
      value: 4,
      unit: 'barreras',
      normalizedScore: 34,
      weight: 1,
      evidenceCoverage: 80,
      confidence: 'high',
      source: 'deterministic',
      methodologyVersion: 'comprensia-index-v1.0-experimental',
      critical: true,
    },
    {
      id: 'm-g-transp',
      dimension: 'G',
      name: 'Claridad en cancelación y consentimiento',
      description: 'Heurísticas de transparencia comunicativa',
      value: 1,
      unit: 'riesgo',
      normalizedScore: 38,
      weight: 1,
      evidenceCoverage: 70,
      confidence: 'medium',
      source: 'deterministic',
      methodologyVersion: 'comprensia-index-v1.0-experimental',
    },
  ];

  return {
    id: 'demo-fixture-before',
    targetUrl: 'fixture://organizacion-demo-ficticia/solicitud',
    pageTitle: 'Organización Demo (Ficticia) — Portal de Solicitudes',
    documentLanguage: 'es',
    scopeLabel: 'Demo fixture — reproducible local test (página única)',
    mode: 'local-fixture',
    status: 'completed',
    startedAt: now,
    completedAt: now,
    findings,
    coverage: {
      automatedChecksRun: ['Contraste determinista', 'Etiquetas y alt', 'Jerarquía de encabezados', 'Longitud de frase y jerga', 'Peso de transferencia', 'Heurísticas de transparencia'],
      manualReviewRequired: ['Validación jurídica de invariantes', 'Prueba de comprensión con personas destinatarias', 'Navegación completa con lector de pantalla'],
      notEvaluated: ['Sitio web completo (solo 1 página de prueba)', 'Conformidad legal formal'],
      coveragePercent: 78,
    },
    assets: {
      totalTransferBytes: 1480 * 1024,
      htmlBytes: 18400,
      inlineCssBytes: 4200,
      inlineScriptBytes: 12000,
      externalScriptsCount: 3,
      externalStylesheetsCount: 2,
      imagesCount: 2,
      imagesWithoutAlt: 1,
      fontsReferencedCount: 2,
    },
    languageSummary: {
      detectedLanguage: 'es',
      wordCount: 36,
      sentenceCount: 2,
      paragraphCount: 2,
      avgWordsPerSentence: 18,
      longSentencesCount: 1,
      complexTerms: ['cumplimentación', 'acreditación'],
      unexplainedAcronyms: [],
      bureaucraticPhrases: ['«la cumplimentación de la presente solicitud» -> «presentar esta solicitud»'],
      passiveHeuristics: ['estará supeditada'],
      highStakesDetected: true,
      highStakesSignals: ['solicitud', 'requisitos', 'normativa'],
      invariants: { numbers: [], dates: [], negations: [], conditions: [] },
      limitations: ['Local deterministic fixture for demonstration only.'],
    },
    comprensiaIndex: calculateComprensiaIndex(metrics, findings),
    environment: {
      engineVersion: 'comprensia-demo-1.0',
      methodologyVersion: 'comprensia-index-v1.0-experimental',
      mode: 'local-fixture',
      stateLabel: 'Local demo fixture',
      aiUsed: false,
    },
    limitations: ['Demo fixture — reproducible local test. Fictional organisation data.'],
  };
}

function buildFictionalAfterAudit(): Audit {
  const now = '2026-12-11T18:01:00.000Z';
  const findings: AuditFinding[] = [
    {
      id: 'demo-a1',
      auditId: 'demo-fixture-after',
      source: 'claritas-rule',
      classification: 'manually-confirmed',
      category: 'understandable',
      title: 'Pendiente de revisión humana final: confirmar vigencia normativa con titular',
      description: 'La reescritura en lenguaje claro mantiene requisitos y condiciones, pero la equivalencia jurídica la confirma la entidad.',
      severity: 'info',
      confidence: 'high',
      verification: 'manual-required',
      standardReferences: ['iso-24495-1', 'rd-707-2026'],
      recommendation: 'Validar el texto final con la persona responsable del programa antes de publicar.',
      effort: 'low',
      status: 'needs-review',
      createdAt: now,
    },
  ];

  const metrics: ComprensiaMetric[] = [
    {
      id: 'm-e-bytes',
      dimension: 'E',
      name: 'Peso de página transferido',
      description: 'Reducción medida tras eliminar recurso decorativo pesado',
      value: 142,
      unit: 'KB',
      normalizedScore: 92,
      weight: 1,
      evidenceCoverage: 85,
      confidence: 'high',
      source: 'measured',
      methodologyVersion: 'comprensia-index-v1.0-experimental',
    },
    {
      id: 'm-s-a11y',
      dimension: 'S',
      name: 'Reglas automáticas de accesibilidad y claridad',
      description: 'Contraste 12,8:1, etiqueta asociada, enlace descriptivo y lenguaje claro',
      value: 0,
      unit: 'barreras automáticas',
      normalizedScore: 88,
      weight: 1,
      evidenceCoverage: 80,
      confidence: 'high',
      source: 'deterministic',
      methodologyVersion: 'comprensia-index-v1.0-experimental',
    },
    {
      id: 'm-g-transp',
      dimension: 'G',
      name: 'Claridad en cancelación y consentimiento',
      description: 'Baja digital en un paso explicada con plazo claro',
      value: 0,
      unit: 'riesgos detectados',
      normalizedScore: 86,
      weight: 1,
      evidenceCoverage: 75,
      confidence: 'medium',
      source: 'deterministic',
      methodologyVersion: 'comprensia-index-v1.0-experimental',
    },
  ];

  return {
    id: 'demo-fixture-after',
    targetUrl: 'fixture://organizacion-demo-ficticia/solicitud-mejorada',
    pageTitle: 'Organización Demo (Ficticia) — Versión Transformada',
    documentLanguage: 'es',
    scopeLabel: 'Demo fixture — reproducible local test (transformación aplicada)',
    mode: 'local-fixture',
    status: 'completed',
    startedAt: now,
    completedAt: now,
    findings,
    coverage: {
      automatedChecksRun: ['Contraste determinista (12,8:1)', 'Etiquetas y alt verificados', 'Longitud de frase optimizada', 'Peso reducido en 90,4%'],
      manualReviewRequired: ['Validación con personas usuarias reales', 'Confirmación jurídica por la entidad titular'],
      notEvaluated: ['Conformidad legal automática (requiere auditoría integral)'],
      coveragePercent: 80,
    },
    assets: {
      totalTransferBytes: 142 * 1024,
      htmlBytes: 16200,
      inlineCssBytes: 3800,
      inlineScriptBytes: 2400,
      externalScriptsCount: 1,
      externalStylesheetsCount: 1,
      imagesCount: 1,
      imagesWithoutAlt: 0,
      fontsReferencedCount: 1,
    },
    languageSummary: {
      detectedLanguage: 'es',
      wordCount: 28,
      sentenceCount: 2,
      paragraphCount: 2,
      avgWordsPerSentence: 14,
      longSentencesCount: 0,
      complexTerms: [],
      unexplainedAcronyms: [],
      bureaucraticPhrases: [],
      passiveHeuristics: [],
      highStakesDetected: true,
      highStakesSignals: ['solicitud', 'requisitos', 'normativa'],
      invariants: { numbers: [], dates: [], negations: [], conditions: [] },
      limitations: ['Local demonstration transformation; requires human confirmation.'],
    },
    comprensiaIndex: calculateComprensiaIndex(metrics, findings),
    environment: {
      engineVersion: 'comprensia-demo-1.0',
      methodologyVersion: 'comprensia-index-v1.0-experimental',
      mode: 'local-fixture',
      stateLabel: 'Local demo fixture',
      aiUsed: false,
    },
    limitations: ['Demo fixture — reproducible local test. Automated pass is not legal certification.'],
  };
}

export const DEMO_FIXTURES: Record<'fictional-org' | 'cp-demo-001', DemoPageState> = {
  'fictional-org': {
    id: 'fictional-org',
    label: 'Escenario Demo Day (Organización Ficticia)',
    organisationName: 'Organización Demo — Ficticia',
    disclaimer: 'Demo fixture — reproducible local test. Entidad y datos ficticios para demostración en directo.',
    before: {
      heading: 'Portal de Tramitación',
      subHeading: 'Información general del programa',
      heroParagraph:
        'La cumplimentación de la presente solicitud estará supeditada a la acreditación fehaciente de los requisitos estipulados en la normativa de aplicación.',
      actionLinkText: 'Pulsa aquí',
      formLabelMissing: true,
      formPlaceholder: 'Correo electrónico',
      imageAltMissing: true,
      cancellationClause:
        'La baja deberá tramitarse con preaviso indeterminado en horario presencial.',
      hasContinuousAnimation: true,
      contrastColors: { fg: '#8592A1', bg: '#F1F5F9', ratio: 2.53 },
      fontSizePx: 12,
      transferBytes: 1480 * 1024,
      audit: buildFictionalBeforeAudit(),
    },
    after: {
      heading: 'Solicita el programa de ayuda',
      subHeading: 'Qué necesitas antes de empezar',
      heroParagraph:
        'Para presentar esta solicitud, debes demostrar que cumples los requisitos establecidos en la normativa.',
      actionLinkText: 'Consultar los requisitos de acceso y documentación',
      formLabel: 'Tu correo electrónico (para recibir confirmación)',
      imageAlt: 'Ilustración esquemática de los tres pasos para enviar la solicitud',
      cancellationClause:
        'Puedes darte de baja en cualquier momento desde este mismo enlace, sin costes adicionales y con efecto inmediato.',
      hasContinuousAnimation: false,
      contrastColors: { fg: '#0F2D4A', bg: '#F8F7F2', ratio: 12.82 },
      fontSizePx: 17,
      transferBytes: 142 * 1024,
      audit: buildFictionalAfterAudit(),
    },
  },
  'cp-demo-001': {
    id: 'cp-demo-001',
    label: 'Caso Sintético CP-DEMO-001 (Memoria 5.0)',
    organisationName: 'Programa de Acompañamiento Sociolaboral (Caso Sintético)',
    disclaimer: 'Demo fixture — reproducible local test. Caso sintético de la Memoria Empresarial 5.0.',
    before: {
      heading: 'Programa de acompañamiento sociolaboral',
      subHeading: 'Información de acceso',
      heroParagraph:
        'El programa de acompañamiento sociolaboral está dirigido a personas mayores de 18 años empadronadas en el municipio que se encuentren en situación de desempleo. La formalización de la solicitud se llevará a cabo mediante el formulario disponible en esta página hasta el 20 de enero, inclusive. Se deberá aportar un documento de identidad y un justificante de empadronamiento. La participación no tiene coste. La presentación de la solicitud no garantiza la admisión.',
      actionLinkText: 'Más información',
      formLabelMissing: true,
      formPlaceholder: 'DNI / NIE',
      imageAltMissing: true,
      cancellationClause: 'La presentación de la solicitud no garantiza la admisión.',
      hasContinuousAnimation: true,
      contrastColors: { fg: '#7B8794', bg: '#F8FAFC', ratio: 3.12 },
      fontSizePx: 13,
      transferBytes: 940 * 1024,
      audit: buildFictionalBeforeAudit(),
    },
    after: {
      heading: 'Programa de acompañamiento sociolaboral',
      subHeading: '¿A quién va dirigido y cómo solicitarlo?',
      heroParagraph:
        'Dirigido a personas que cumplen estas tres condiciones: tienen más de 18 años, están empadronadas en el municipio y están en desempleo. Completa el formulario de esta página hasta el 20 de enero, incluido. Necesitas un documento de identidad y un justificante de empadronamiento. Participar es gratis. Enviar la solicitud no garantiza que te admitan.',
      actionLinkText: 'Ir al formulario de solicitud del programa',
      formLabel: 'Documento de identidad (DNI o NIE)',
      imageAlt: 'Resumen visual de requisitos, plazo hasta el 20 de enero incluido y documentación',
      cancellationClause: 'Participar es gratis. Enviar la solicitud no garantiza que te admitan.',
      hasContinuousAnimation: false,
      contrastColors: { fg: '#0F2D4A', bg: '#F8F7F2', ratio: 12.82 },
      fontSizePx: 17,
      transferBytes: 118 * 1024,
      audit: buildFictionalAfterAudit(),
    },
  },
};
