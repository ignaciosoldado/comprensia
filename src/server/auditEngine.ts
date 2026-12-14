import * as cheerio from 'cheerio';
import { JSDOM } from 'jsdom';
import axe from 'axe-core';
import {
  buildExplainableDimensions,
  groupFindingsByRootCause,
  inferUniversalDimension,
} from '../shared/dimensions';
import {
  analyseEmploymentPostingDeterministically,
  analyseLanguageDeterministically,
} from '../shared/languageMetrics';
import { calculateComprensiaIndex } from '../shared/scoring';
import type {
  AssetBreakdown,
  Audit,
  AuditFinding,
  ComprensiaMetric,
  EmploymentInclusionSummary,
  JourneyAuditSummary,
  ResponsibleRole,
  UniversalDimension,
} from '../shared/types';
import {
  BrowserUnavailableError,
  inspectRenderedUrlWithChromium,
} from './browserEngine';
import { runSemanticPragmaticAnalysis } from './geminiService';
import { safeFetchPublicHtml } from './ssrf';

const VAGUE_LINK_TEXTS = new Set([
  'aquí',
  'pulsa aquí',
  'haz clic aquí',
  'clic aquí',
  'click here',
  'here',
  'read more',
  'leer más',
  'más',
  'more',
  'ver más',
  'enlace',
  'link',
]);

const DARK_PATTERN_URGENCY = [
  /solo quedan \d+ plazas/i,
  /oferta expira en/i,
  /última oportunidad/i,
  /only \d+ left/i,
  /hurry/i,
  /act now/i,
];

function inferResponsibleRole(cat: AuditFinding['category'], dim?: UniversalDimension): ResponsibleRole {
  if (cat === 'language' || dim === 'linguistic' || dim === 'intercultural') return 'copywriter';
  if (cat === 'governance') return 'legal';
  if (dim === 'visual') return 'designer';
  if (dim === 'cognitive') return 'accessibility';
  return 'developer';
}

function buildJourneySummary(
  $: cheerio.CheerioAPI,
  visibleText: string,
  journeyType: JourneyAuditSummary['journeyType'],
  unlabelledFormsCount: number
): JourneyAuditSummary {
  const formSteps = $('form').length;
  const inputsCount = $('input:not([type="hidden"]), select, textarea').length;
  const buttonsCount = $('button, input[type="submit"], a[role="button"]').length;
  const hasCaptcha = /captcha|recaptcha|hcaptcha/i.test($.html());
  const ambiguousWords = (
    visibleText.match(/\b(?:en breve|pronto|cuando proceda|se ruega|as soon as possible|if applicable)\b/gi) ?? []
  ).length;

  const risks: string[] = [];
  if (unlabelledFormsCount > 0) {
    risks.push(`${unlabelledFormsCount} campo(s) de formulario sin etiqueta programática asociada.`);
  }
  if (hasCaptcha) {
    risks.push('Presencia de CAPTCHA detectada: verificar alternativa accesible auditiva o lógica sin carga cognitiva excesiva.');
  }
  if (ambiguousWords > 0) {
    risks.push(`${ambiguousWords} expresión(es) condicionales o temporales ambiguas detectadas en el texto visible.`);
  }
  if (journeyType === 'cancellation' && !/baja|cancelar|cancel/i.test(visibleText)) {
    risks.push('No se localizó una referencia textual explícita al proceso de baja o cancelación en esta URL.');
  }

  return {
    journeyType,
    estimatedSteps: Math.max(1, formSteps + Math.ceil(inputsCount / 4)),
    decisionsRequired: Math.max(1, inputsCount + $('select').length),
    blockingControlsCount: unlabelledFormsCount + (hasCaptcha ? 1 : 0),
    unclearInstructionsCount: ambiguousWords,
    potentialAbandonmentRisks: risks,
    nonTransactionalNotice:
      'Inspección estructural de recorrido sin envío real de formularios, compras ni creación de cuentas externas.',
  };
}

function normalizeLanguageAndPragmatics(
  visibleText: string,
  documentLanguage: string | null,
  auditId: string,
  now: string,
  pageUrl?: string
) {
  const languageSummary = analyseLanguageDeterministically(
    visibleText.slice(0, 12000),
    documentLanguage || 'auto'
  );
  const findings: AuditFinding[] = [];

  if (languageSummary.avgWordsPerSentence > 24 || languageSummary.bureaucraticPhrases.length > 0) {
    findings.push({
      id: `cl-lang-density-${now.slice(-4)}-${Math.random().toString(36).slice(2, 6)}`,
      auditId,
      source: 'claritas-rule',
      classification: 'deterministic-automated',
      category: 'language',
      universalDimension: 'linguistic',
      evidenceStatus: 'confirmed-measurable',
      responsibleRole: 'copywriter',
      title: `Densidad sintáctica elevada (media ${languageSummary.avgWordsPerSentence} palabras/frase)`,
      description:
        languageSummary.bureaucraticPhrases.length > 0
          ? `Expresiones administrativas detectadas (${languageSummary.bureaucraticPhrases.length}): ${languageSummary.bureaucraticPhrases.slice(0, 2).join('; ')}`
          : `${languageSummary.longSentencesCount} frase(s) superan 25 palabras, lo que eleva la carga cognitiva.`,
      severity: 'moderate',
      confidence: 'high',
      verification: 'automated',
      standardReferences: ['iso-24495-1', 'w3c-coga', 'rd-707-2026'],
      pageUrl,
      originalValue: `Media ${languageSummary.avgWordsPerSentence} palabras/frase`,
      suggestedAlternative: 'Dividir oraciones con más de una idea en frases breves (< 20 palabras) en voz activa.',
      rootCauseKey: 'sintaxis-compleja',
      recommendation: 'Simplificar oraciones largas y sustituir perífrasis administrativas conservando cifras y requisitos.',
      effort: 'medium',
      status: 'open',
      createdAt: now,
    });
  }

  for (const prag of (languageSummary.neurodiversityFindings ?? []).slice(0, 3)) {
    findings.push({
      id: `cl-prag-${prag.id}-${Math.random().toString(36).slice(2, 6)}`,
      auditId,
      source: 'claritas-rule',
      classification: 'pending-human-review',
      category: 'understandable',
      universalDimension: 'cognitive',
      evidenceStatus: 'expert-review-required',
      responsibleRole: 'copywriter',
      title: `Ambigüedad pragmática: «${prag.originalExpression}»`,
      description: `${prag.location}. ${prag.potentialBarrier}`,
      severity: 'minor',
      confidence: 'medium',
      verification: 'manual-required',
      standardReferences: ['w3c-coga', 'rd-707-2026'],
      pageUrl,
      originalValue: prag.originalExpression,
      suggestedAlternative: prag.suggestedFormulation,
      rootCauseKey: 'ambiguedad-pragmatica',
      recommendation: prag.suggestedFormulation,
      effort: 'low',
      status: 'needs-review',
      createdAt: now,
    });
  }

  for (const ic of (languageSummary.interculturalFindings ?? []).slice(0, 3)) {
    findings.push({
      id: `cl-ic-${ic.id}-${Math.random().toString(36).slice(2, 6)}`,
      auditId,
      source: 'claritas-rule',
      classification: 'pending-human-review',
      category: 'language',
      universalDimension: 'intercultural',
      evidenceStatus: 'expert-review-required',
      responsibleRole: 'translator',
      title: `Convención cultural o formato ambiguo: «${ic.originalExpression}»`,
      description: `${ic.location} (${ic.marketScope}). ${ic.issueExplanation}`,
      severity: 'info',
      confidence: 'medium',
      verification: 'assisted',
      standardReferences: ['iso-24495-1'],
      pageUrl,
      originalValue: ic.originalExpression,
      suggestedAlternative: ic.neutralAlternative,
      rootCauseKey: `intercultural-${ic.category}`,
      recommendation: `${ic.neutralAlternative} Opción contextual: ${ic.contextualExplanationOption}`,
      effort: 'low',
      status: 'needs-review',
      createdAt: now,
    });
  }

  return { languageSummary, langFindings: findings };
}

export async function analyzeHtmlDeterministically(params: {
  auditId: string;
  targetUrl: string;
  html: string;
  bytesReceived: number;
  mode: 'static' | 'uploaded-html' | 'local-fixture';
  stateLabel: Audit['environment']['stateLabel'];
  journeyType?: JourneyAuditSummary['journeyType'];
  includeEmployment?: boolean;
  projectId?: string;
}): Promise<Audit> {
  const startedAt = new Date().toISOString();
  const $ = cheerio.load(params.html);

  const pageTitle = $('title').first().text().trim() || '(Sin título <title>)';
  const documentLanguage = $('html').attr('lang')?.trim() || null;

  const inlineCssBytes = $('style')
    .toArray()
    .reduce((sum, el) => sum + Buffer.byteLength($(el).html() || '', 'utf8'), 0);
  const inlineScriptBytes = $('script:not([src])')
    .toArray()
    .reduce((sum, el) => sum + Buffer.byteLength($(el).html() || '', 'utf8'), 0);
  const externalScriptsCount = $('script[src]').length;
  const externalStylesheetsCount = $('link[rel="stylesheet"]').length;
  const images = $('img').toArray();
  const imagesWithoutAlt = images.filter((el) => $(el).attr('alt') === undefined).length;
  const fontsReferencedCount = $('link[href*="fonts"], style:contains("@font-face")').length;

  const assets: AssetBreakdown = {
    totalTransferBytes: params.bytesReceived,
    htmlBytes: params.bytesReceived,
    inlineCssBytes,
    inlineScriptBytes,
    externalScriptsCount,
    externalStylesheetsCount,
    imagesCount: images.length,
    imagesWithoutAlt,
    fontsReferencedCount,
  };

  const $textClone = cheerio.load(params.html);
  $textClone('script, style, noscript, svg').remove();
  const visibleText = $textClone('body').text().replace(/\s+/g, ' ').trim();

  const findings: AuditFinding[] = [];
  const now = new Date().toISOString();

  // Axe-core static DOM pass
  let axeExecuted = false;
  try {
    const dom = new JSDOM(params.html, {
      url: params.targetUrl.startsWith('http') ? params.targetUrl : 'https://example.org/',
    });
    const axeResults = await axe.run(dom.window.document.documentElement as unknown as Element, {
      rules: {
        'color-contrast': { enabled: false }, // Static JSDOM has no computed external CSS paint
      },
    });
    axeExecuted = true;
    for (const violation of axeResults.violations.slice(0, 20)) {
      const firstNode = violation.nodes[0];
      const severityMap: Record<string, AuditFinding['severity']> = {
        critical: 'critical',
        serious: 'serious',
        moderate: 'moderate',
        minor: 'minor',
      };
      const cat: AuditFinding['category'] = violation.tags.includes('cat.language')
        ? 'understandable'
        : violation.tags.includes('cat.keyboard')
          ? 'operable'
          : violation.tags.includes('cat.aria') || violation.tags.includes('cat.parsing')
            ? 'robust'
            : 'perceivable';

      const dim: UniversalDimension =
        cat === 'understandable'
          ? 'cognitive'
          : cat === 'operable'
            ? 'motor'
            : cat === 'robust'
              ? 'technical'
              : 'visual';

      findings.push({
        id: `axe-${violation.id}-${findings.length + 1}`,
        auditId: params.auditId,
        source: 'axe',
        classification: 'deterministic-automated',
        category: cat,
        universalDimension: dim,
        evidenceStatus: 'confirmed-measurable',
        responsibleRole: inferResponsibleRole(cat, dim),
        title: `${violation.help} (${violation.nodes.length} elemento${violation.nodes.length === 1 ? '' : 's'})`,
        description: violation.description,
        severity: severityMap[violation.impact || 'moderate'] || 'moderate',
        confidence: 'high',
        verification: 'automated',
        standardReferences: ['wcag-2-2', 'en-301-549'],
        pageUrl: params.targetUrl,
        selector: firstNode?.target?.join(' '),
        htmlSnippet: firstNode?.html?.slice(0, 180),
        originalValue: firstNode?.html?.slice(0, 140),
        rootCauseKey: `axe-${violation.id}`,
        evidence: [
          {
            id: `ev-axe-${violation.id}`,
            type: 'dom',
            value: `${violation.id}: ${firstNode?.failureSummary || violation.help}`,
            source: `axe-core ${axe.version} (DOM estático)`,
            capturedAt: now,
            reproducible: true,
          },
        ],
        recommendation: violation.help,
        effort: 'low',
        status: 'open',
        createdAt: now,
      });
    }
    dom.window.close();
  } catch {
    axeExecuted = false;
  }

  // Deterministic structural checks
  if ($('h1').length === 0) {
    findings.push({
      id: `cl-no-h1-${findings.length + 1}`,
      auditId: params.auditId,
      source: 'claritas-rule',
      classification: 'deterministic-automated',
      category: 'operable',
      universalDimension: 'technical',
      evidenceStatus: 'confirmed-measurable',
      responsibleRole: 'developer',
      title: 'Ausencia de encabezado principal <h1> en el documento HTML',
      description: 'No se detectó ningún elemento <h1>, lo que dificulta identificar el propósito de la página por lector de pantalla.',
      severity: 'moderate',
      confidence: 'high',
      verification: 'automated',
      standardReferences: ['wcag-2-2', 'w3c-coga'],
      pageUrl: params.targetUrl,
      rootCauseKey: 'missing-h1',
      recommendation: 'Añadir un encabezado <h1> único que describa claramente el tema principal de la página.',
      codeSuggestion: '<h1>Título claro del servicio o trámite</h1>',
      effort: 'low',
      status: 'open',
      createdAt: now,
    });
  }

  const headingLevels = $('h1, h2, h3, h4, h5, h6')
    .toArray()
    .map((el) => Number((el as { tagName?: string }).tagName?.slice(1) || 0));
  for (let i = 1; i < headingLevels.length; i++) {
    if (headingLevels[i] - headingLevels[i - 1] > 1) {
      findings.push({
        id: `cl-heading-skip-${findings.length + 1}`,
        auditId: params.auditId,
        source: 'claritas-rule',
        classification: 'deterministic-automated',
        category: 'perceivable',
        universalDimension: 'technical',
        evidenceStatus: 'confirmed-measurable',
        responsibleRole: 'developer',
        title: `Salto en jerarquía de encabezados (h${headingLevels[i - 1]} → h${headingLevels[i]})`,
        description: 'Omitir niveles de encabezado rompe la navegación por índice para tecnologías de asistencia.',
        severity: 'minor',
        confidence: 'high',
        verification: 'automated',
        standardReferences: ['wcag-2-2'],
        pageUrl: params.targetUrl,
        rootCauseKey: 'heading-skip',
        recommendation: 'Ordenar los encabezados secuencialmente sin saltar de nivel.',
        effort: 'low',
        status: 'open',
        createdAt: now,
      });
      break;
    }
  }

  const vagueLinks = $('a')
    .toArray()
    .filter((el) => VAGUE_LINK_TEXTS.has($(el).text().trim().toLowerCase()));
  if (vagueLinks.length > 0) {
    const sampleLink = $(vagueLinks[0]).text().trim();
    findings.push({
      id: `cl-vague-links-${findings.length + 1}`,
      auditId: params.auditId,
      source: 'claritas-rule',
      classification: 'deterministic-automated',
      category: 'understandable',
      universalDimension: 'cognitive',
      evidenceStatus: 'confirmed-measurable',
      responsibleRole: 'copywriter',
      title: `${vagueLinks.length} enlace(s) con texto genérico («${sampleLink}»)`,
      description: 'Los textos aislados no informan del destino cuando se listan en lectores de pantalla.',
      severity: 'moderate',
      confidence: 'high',
      verification: 'automated',
      standardReferences: ['wcag-2-2', 'w3c-coga'],
      pageUrl: params.targetUrl,
      originalValue: sampleLink,
      suggestedAlternative: 'Describir el destino concreto, ej. «Consultar requisitos de la solicitud».',
      rootCauseKey: 'vague-links',
      recommendation: 'Reemplazar enlaces genéricos por descripciones específicas de su destino.',
      effort: 'low',
      status: 'open',
      createdAt: now,
    });
  }

  const viewportMeta = $('meta[name="viewport"]').attr('content') || '';
  if (/user-scalable\s*=\s*no|maximum-scale\s*=\s*1(\.0)?\b/i.test(viewportMeta)) {
    findings.push({
      id: `cl-viewport-zoom-${findings.length + 1}`,
      auditId: params.auditId,
      source: 'claritas-rule',
      classification: 'deterministic-automated',
      category: 'perceivable',
      universalDimension: 'visual',
      evidenceStatus: 'confirmed-measurable',
      responsibleRole: 'developer',
      title: 'El meta viewport bloquea el zoom del usuario',
      description: `Valor detectado: "${viewportMeta}". Impide ampliar la página al 200%.`,
      severity: 'critical',
      confidence: 'high',
      verification: 'automated',
      standardReferences: ['wcag-2-2', 'en-301-549'],
      pageUrl: params.targetUrl,
      selector: 'meta[name="viewport"]',
      originalValue: viewportMeta,
      codeSuggestion: '<meta name="viewport" content="width=device-width, initial-scale=1.0" />',
      rootCauseKey: 'viewport-zoom-block',
      recommendation: 'Eliminar user-scalable=no y maximum-scale=1.',
      effort: 'low',
      status: 'open',
      createdAt: now,
    });
  }

  const { languageSummary, langFindings } = normalizeLanguageAndPragmatics(
    visibleText,
    documentLanguage,
    params.auditId,
    now,
    params.targetUrl
  );
  findings.push(...langFindings);

  if (externalScriptsCount > 8 || params.bytesReceived > 250_000) {
    findings.push({
      id: `cl-sust-weight-${findings.length + 1}`,
      auditId: params.auditId,
      source: 'claritas-rule',
      classification: 'measured',
      category: 'sustainability',
      universalDimension: 'technical',
      evidenceStatus: 'confirmed-measurable',
      responsibleRole: 'developer',
      title: `HTML de ${(params.bytesReceived / 1024).toFixed(1)} KB y ${externalScriptsCount} scripts externos declarados`,
      description: 'Mayor volumen inicial de documento y dependencias incrementa consumo de red y tiempo de arranque en conexiones limitadas.',
      severity: 'minor',
      confidence: 'high',
      verification: 'automated',
      standardReferences: ['w3c-wsg'],
      pageUrl: params.targetUrl,
      rootCauseKey: 'heavy-html-scripts',
      recommendation: 'Auditar scripts no esenciales, aplicar defer y comprimir HTML/CSS en línea.',
      effort: 'medium',
      status: 'open',
      createdAt: now,
    });
  }

  const precheckedBoxes = $('input[type="checkbox"][checked]').length;
  if (precheckedBoxes > 0) {
    findings.push({
      id: `cl-gov-precheck-${findings.length + 1}`,
      auditId: params.auditId,
      source: 'claritas-rule',
      classification: 'pending-human-review',
      category: 'governance',
      universalDimension: 'standards',
      evidenceStatus: 'expert-review-required',
      responsibleRole: 'legal',
      title: `Casilla(s) premarcadas en HTML (${precheckedBoxes}) — revisar consentimiento`,
      description: 'Las casillas premarcadas pueden invalidar el consentimiento expreso; requiere revisión jurídica.',
      severity: 'serious',
      confidence: 'medium',
      verification: 'manual-required',
      standardReferences: ['gdpr-2016-679'],
      pageUrl: params.targetUrl,
      rootCauseKey: 'prechecked-consent',
      recommendation: 'Dejar las casillas opcionales y de consentimiento desmarcadas por defecto.',
      effort: 'low',
      status: 'needs-review',
      createdAt: now,
    });
  }

  if (DARK_PATTERN_URGENCY.some((r) => r.test(visibleText))) {
    findings.push({
      id: `cl-gov-urgency-${findings.length + 1}`,
      auditId: params.auditId,
      source: 'claritas-rule',
      classification: 'pending-human-review',
      category: 'governance',
      universalDimension: 'standards',
      evidenceStatus: 'expert-review-required',
      responsibleRole: 'legal',
      title: 'Mensaje de escasez o urgencia temporal detectado — revisar veracidad',
      description: 'El texto contiene expresiones de urgencia; confirmar que responde a un límite factual verificable.',
      severity: 'moderate',
      confidence: 'low',
      verification: 'manual-required',
      standardReferences: ['gdpr-2016-679', 'iso-24495-2'],
      pageUrl: params.targetUrl,
      rootCauseKey: 'urgency-pattern',
      recommendation: 'Asegurar evidencia objetiva de cualquier límite temporal o de plazas mostrado al público.',
      effort: 'low',
      status: 'needs-review',
      createdAt: now,
    });
  }

  const unlabelledCount = $('input:not([type="hidden"]):not([type="submit"]), select, textarea')
    .toArray()
    .filter((el) => {
      const id = $(el).attr('id');
      const hasLabel = id ? $(`label[for="${id}"]`).length > 0 : false;
      const inLabel = $(el).closest('label').length > 0;
      const aria = $(el).attr('aria-label') || $(el).attr('aria-labelledby');
      return !hasLabel && !inLabel && !aria;
    }).length;

  const journeySummary = params.journeyType
    ? buildJourneySummary($, visibleText, params.journeyType, unlabelledCount)
    : undefined;

  const employmentAnalysis = params.includeEmployment
    ? analyseEmploymentPostingDeterministically(visibleText)
    : undefined;

  const criticalCount = findings.filter((f) => f.severity === 'critical').length;
  const seriousCount = findings.filter((f) => f.severity === 'serious').length;
  const socialPenalty = criticalCount * 22 + seriousCount * 12 + findings.length * 4;
  const socialScore = Math.max(15, Math.min(95, 95 - socialPenalty));
  const htmlKb = params.bytesReceived / 1024;
  const envScore = Math.max(25, Math.min(95, Math.round(95 - htmlKb / 12 - externalScriptsCount * 2.5)));
  const govFindingsCount = findings.filter((f) => f.category === 'governance').length;
  const govScore = govFindingsCount === 0 ? null : Math.max(30, 82 - govFindingsCount * 18);

  const metrics: ComprensiaMetric[] = [
    {
      id: 'm-env-html',
      dimension: 'E',
      name: 'Tamaño HTML transferido y scripts declarados',
      description: 'Medido sobre el documento HTML analizado; no incluye descarga de medios externos en navegador',
      value: Number(htmlKb.toFixed(1)),
      unit: 'KB HTML',
      normalizedScore: envScore,
      weight: 1,
      evidenceCoverage: 45,
      confidence: 'medium',
      source: 'measured',
      methodologyVersion: 'comprensia-index-v1.0-experimental',
    },
    {
      id: 'm-soc-axe',
      dimension: 'S',
      name: 'Barreras automáticas (axe-core estático + lingüística)',
      description: 'Reglas deterministas estáticas; requiere modo navegador renderizado para contraste y teclado real',
      value: findings.filter((f) => f.category !== 'sustainability' && f.category !== 'governance').length,
      unit: 'hallazgos',
      normalizedScore: socialScore,
      weight: 1,
      evidenceCoverage: axeExecuted ? 55 : 40,
      confidence: 'medium',
      source: 'deterministic',
      methodologyVersion: 'comprensia-index-v1.0-experimental',
      critical: criticalCount > 0,
    },
    {
      id: 'm-gov-heur',
      dimension: 'G',
      name: 'Heurísticas de transparencia en HTML',
      description:
        govScore === null
          ? 'Sin señales automáticas negativas; cobertura insuficiente sin revisión humana de avisos legales'
          : 'Riesgos heurísticos detectados para revisión humana',
      value: govFindingsCount,
      unit: 'alertas',
      normalizedScore: govScore,
      weight: 1,
      evidenceCoverage: govScore === null ? 20 : 45,
      confidence: 'low',
      source: 'deterministic',
      methodologyVersion: 'comprensia-index-v1.0-experimental',
    },
  ];

  const dimensions = buildExplainableDimensions({
    findings,
    interculturalCount: languageSummary.interculturalFindings?.length ?? 0,
    neurodiversityCount: languageSummary.neurodiversityFindings?.length ?? 0,
    mode: params.mode,
  });

  const rootCauses = groupFindingsByRootCause(findings);
  const completedAt = new Date().toISOString();

  return {
    id: params.auditId,
    projectId: params.projectId,
    targetUrl: params.targetUrl,
    pageTitle,
    documentLanguage,
    scopeLabel:
      params.mode === 'uploaded-html'
        ? 'Documento HTML local aportado por el usuario (sin petición de red)'
        : 'Auditoría estática de una URL (HTML inicial sin ejecución JS)',
    mode: params.mode,
    status: 'completed',
    startedAt,
    completedAt,
    findings,
    coverage: {
      automatedChecksRun: [
        ...(axeExecuted ? [`axe-core v${axe.version} (DOM estático)`] : []),
        'Idioma del documento, título y meta viewport',
        'Jerarquía de encabezados, etiquetas de formulario y enlaces genéricos',
        'Métricas lingüísticas, Fernández-Huerta / INFLESZ y cribado pragmático',
        'Peso HTML inicial y scripts externos declarados',
      ],
      manualReviewRequired: [
        'Contraste visual computado sobre CSS externo (ejecutar modo navegador renderizado)',
        'Recorrido completo de teclado y lector de pantalla',
        'Equivalencia jurídica y comprensión con personas usuarias',
      ],
      notEvaluated: [
        'DOM dinámico generado tras ejecución JavaScript en cliente',
        'Resto de rutas del dominio',
        'Conformidad jurídica formal (WCAG / EN 301 549 / RD 707/2026)',
      ],
      coveragePercent: axeExecuted ? 44 : 32,
    },
    assets,
    languageSummary,
    comprensiaIndex: calculateComprensiaIndex(metrics, findings),
    dimensions,
    pagesAudited: [
      { url: params.targetUrl, title: pageTitle, bytes: params.bytesReceived, findingsCount: findings.length },
    ],
    rootCauses,
    journeySummary,
    employmentSummary: employmentAnalysis,
    environment: {
      engineVersion: 'comprensia-static-1.5',
      axeVersion: axeExecuted ? axe.version : undefined,
      methodologyVersion: 'comprensia-index-v1.0-experimental',
      mode: params.mode,
      stateLabel: params.stateLabel,
      aiUsed: false,
    },
    limitations: [
      'Análisis sobre HTML estático; no evalúa estilos computados tras carga CSS/JS externa ni flujos tras inicio de sesión.',
      'La ausencia de errores automáticos no constituye certificación ni cumplimiento normativo completo.',
    ],
  };
}

export async function analyzeRenderedUrl(params: {
  auditId: string;
  targetUrl: string;
  allowExactLocalOrigin?: string;
  journeyType?: JourneyAuditSummary['journeyType'];
  includeEmployment?: boolean;
  projectId?: string;
}): Promise<{ audit: Audit; discoveredLinks: string[] }> {
  const startedAt = new Date().toISOString();
  const rendered = await inspectRenderedUrlWithChromium(params.targetUrl, {
    allowExactLocalOrigin: params.allowExactLocalOrigin,
  });

  const $ = cheerio.load(rendered.renderedHtml);
  const inlineCssBytes = $('style')
    .toArray()
    .reduce((sum, el) => sum + Buffer.byteLength($(el).html() || '', 'utf8'), 0);
  const inlineScriptBytes = $('script:not([src])')
    .toArray()
    .reduce((sum, el) => sum + Buffer.byteLength($(el).html() || '', 'utf8'), 0);

  const assets: AssetBreakdown = {
    totalTransferBytes: rendered.bytesEstimated,
    htmlBytes: Buffer.byteLength(rendered.renderedHtml, 'utf8'),
    inlineCssBytes,
    inlineScriptBytes,
    externalScriptsCount: $('script[src]').length,
    externalStylesheetsCount: $('link[rel="stylesheet"]').length,
    imagesCount: $('img').length,
    imagesWithoutAlt: $('img').toArray().filter((el) => $(el).attr('alt') === undefined).length,
    fontsReferencedCount: $('link[href*="fonts"]').length,
  };

  const now = new Date().toISOString();
  const findings: AuditFinding[] = [];

  // 1. Live axe-core violations (including computed color-contrast!)
  for (const v of rendered.axeViolations) {
    const first = v.nodes[0];
    const severityMap: Record<string, AuditFinding['severity']> = {
      critical: 'critical',
      serious: 'serious',
      moderate: 'moderate',
      minor: 'minor',
    };
    const cat: AuditFinding['category'] = v.tags.includes('cat.language')
      ? 'understandable'
      : v.tags.includes('cat.keyboard')
        ? 'operable'
        : v.tags.includes('cat.aria') || v.tags.includes('cat.parsing')
          ? 'robust'
          : 'perceivable';
    const dim = inferUniversalDimension({
      category: cat,
      universalDimension: v.id === 'color-contrast' ? 'visual' : undefined,
    } as AuditFinding);

    findings.push({
      id: `raxe-${v.id}-${findings.length + 1}`,
      auditId: params.auditId,
      source: 'axe',
      classification: 'deterministic-automated',
      category: cat,
      universalDimension: dim,
      evidenceStatus: 'confirmed-measurable',
      responsibleRole: inferResponsibleRole(cat, dim),
      title: `${v.help} (${v.totalNodes} elemento${v.totalNodes === 1 ? '' : 's'})`,
      description: v.description,
      severity: severityMap[v.impact] || 'moderate',
      confidence: 'high',
      verification: 'automated',
      standardReferences: ['wcag-2-2', 'en-301-549'],
      pageUrl: rendered.finalUrl,
      selector: first?.target?.join(' '),
      htmlSnippet: first?.html,
      originalValue: first?.failureSummary || first?.html,
      rootCauseKey: `axe-${v.id}`,
      evidence: [
        {
          id: `ev-raxe-${v.id}`,
          type: 'dom',
          value: `${v.id}: ${first?.failureSummary || v.help}`,
          source: `axe-core ${axe.version} (Chromium renderizado)`,
          capturedAt: now,
          reproducible: true,
        },
      ],
      recommendation: v.help,
      effort: 'low',
      status: 'open',
      createdAt: now,
    });
  }

  // 2. Measured CSS Contrast Pairs
  for (const c of rendered.telemetry.contrastFailuresMeasured.slice(0, 6)) {
    findings.push({
      id: `rcon-${findings.length + 1}`,
      auditId: params.auditId,
      source: 'rendered-browser',
      classification: 'measured',
      category: 'perceivable',
      universalDimension: 'visual',
      evidenceStatus: 'confirmed-measurable',
      responsibleRole: 'designer',
      title: `Contraste CSS medido insuficiente (${c.ratio}:1 frente a ${c.requiredRatio}:1 en ${c.selector})`,
      description: `Texto «${c.textSample}» renderizado con color ${c.fgHex} sobre fondo efectivo ${c.bgHex}. Incumple WCAG 2.2 AA (${c.requiredRatio}:1).`,
      severity: c.ratio < 3.0 ? 'critical' : 'serious',
      confidence: 'high',
      verification: 'automated',
      standardReferences: ['wcag-2-2', 'en-301-549'],
      pageUrl: rendered.finalUrl,
      selector: c.selector,
      originalValue: `${c.fgHex} sobre ${c.bgHex} (${c.ratio}:1)`,
      suggestedAlternative: `Cambiar primer plano a ${c.suggestedFg}`,
      codeSuggestion: `${c.selector} {\n  color: ${c.suggestedFg};\n  background-color: ${c.bgHex};\n}`,
      rootCauseKey: `contrast-${c.fgHex}-${c.bgHex}`,
      recommendation: `Ajustar el color de texto de ${c.fgHex} a ${c.suggestedFg} (o aumentar luminancia del fondo) y reauditar hasta alcanzar ≥ ${c.requiredRatio}:1.`,
      effort: 'low',
      status: 'open',
      createdAt: now,
    });
  }

  // 3. Touch / Interactive Target Size (< 24x24px WCAG 2.2 SC 2.5.8)
  if (rendered.telemetry.undersizedTargetsCount > 0) {
    const sample = rendered.telemetry.undersizedTargetSamples[0];
    findings.push({
      id: `rmot-target-${findings.length + 1}`,
      auditId: params.auditId,
      source: 'rendered-browser',
      classification: 'measured',
      category: 'operable',
      universalDimension: 'motor',
      evidenceStatus: 'confirmed-measurable',
      responsibleRole: 'designer',
      title: `${rendered.telemetry.undersizedTargetsCount} objetivo(s) interactivos menores a 24×24 px`,
      description: `Ejemplo medido: ${sample.selector} («${sample.text}») mide ${sample.width}×${sample.height} px.`,
      severity: 'moderate',
      confidence: 'high',
      verification: 'automated',
      standardReferences: ['wcag-2-2'],
      pageUrl: rendered.finalUrl,
      selector: sample.selector,
      originalValue: `${sample.width}×${sample.height} px`,
      suggestedAlternative: 'Mínimo 24×24 px (recomendado 44×44 px en controles táctiles)',
      codeSuggestion: `${sample.selector} {\n  min-width: 44px;\n  min-height: 44px;\n}`,
      rootCauseKey: 'undersized-targets',
      recommendation: 'Ampliar área clickable o padding sin solapar controles adyacentes.',
      effort: 'low',
      status: 'open',
      createdAt: now,
    });
  }

  // 4. Mobile 390px Horizontal Overflow
  if (rendered.telemetry.mobileOverflowPx > 4) {
    findings.push({
      id: `rmob-overflow-${findings.length + 1}`,
      auditId: params.auditId,
      source: 'rendered-browser',
      classification: 'measured',
      category: 'perceivable',
      universalDimension: 'visual',
      evidenceStatus: 'confirmed-measurable',
      responsibleRole: 'developer',
      title: `Desbordamiento horizontal en móvil 390px (+${rendered.telemetry.mobileOverflowPx} px)`,
      description: 'La página obliga a desplazamiento horizontal en un viewport estrecho de 390 px (WCAG 1.4.10 Reflow).',
      severity: 'serious',
      confidence: 'high',
      verification: 'automated',
      standardReferences: ['wcag-2-2', 'en-301-549'],
      pageUrl: rendered.finalUrl,
      originalValue: `scrollWidth excede viewport en ${rendered.telemetry.mobileOverflowPx} px`,
      codeSuggestion: 'img, table, pre { max-width: 100%; overflow-x: auto; }',
      rootCauseKey: 'mobile-overflow',
      recommendation: 'Revisar elementos de ancho fijo o contenedores sin ajuste flex/grid en móvil.',
      effort: 'medium',
      status: 'open',
      createdAt: now,
    });
  }

  // 5. Keyboard trap or missing focus style
  if (rendered.telemetry.potentialKeyboardTrap || rendered.telemetry.focusMissingCount > 0) {
    findings.push({
      id: `rkey-focus-${findings.length + 1}`,
      auditId: params.auditId,
      source: 'rendered-browser',
      classification: 'measured',
      category: 'operable',
      universalDimension: 'motor',
      evidenceStatus: rendered.telemetry.potentialKeyboardTrap ? 'confirmed-measurable' : 'expert-review-required',
      responsibleRole: 'developer',
      title: rendered.telemetry.potentialKeyboardTrap
        ? 'Posible trampa de teclado detectada durante recorrido Tab'
        : `${rendered.telemetry.focusMissingCount} elemento(s) enfocados por Tab sin indicador visual obvio`,
      description: `Se probaron 12 pulsaciones Tab (${rendered.telemetry.keyboardTabStops} paradas únicas).`,
      severity: rendered.telemetry.potentialKeyboardTrap ? 'critical' : 'moderate',
      confidence: 'medium',
      verification: 'automated',
      standardReferences: ['wcag-2-2'],
      pageUrl: rendered.finalUrl,
      codeSuggestion: ':focus-visible {\n  outline: 3px solid #0F2D4A;\n  outline-offset: 2px;\n}',
      rootCauseKey: 'keyboard-focus',
      recommendation: 'Garantizar foco visible de alto contraste en todos los controles y orden lógico por teclado.',
      effort: 'low',
      status: 'open',
      createdAt: now,
    });
  }

  // 6. Media captions / autoplay / reduced motion
  if (rendered.telemetry.mediaWithoutCaptionsCount > 0 || rendered.telemetry.autoplayMediaCount > 0) {
    findings.push({
      id: `raud-media-${findings.length + 1}`,
      auditId: params.auditId,
      source: 'rendered-browser',
      classification: 'measured',
      category: 'perceivable',
      universalDimension: 'auditory',
      evidenceStatus: 'confirmed-measurable',
      responsibleRole: 'developer',
      title: `Barreras multimedia: ${rendered.telemetry.mediaWithoutCaptionsCount} vídeo(s) sin <track> y ${rendered.telemetry.autoplayMediaCount} reproducción automática`,
      description: 'Los contenidos multimedia sin subtítulos ni control de pausa excluyen a personas sordas y generan sobrecarga sensorial.',
      severity: 'serious',
      confidence: 'high',
      verification: 'automated',
      standardReferences: ['wcag-2-2', 'en-301-549'],
      pageUrl: rendered.finalUrl,
      codeSuggestion: '<video controls>\n  <track kind="captions" src="subtitulos-es.vtt" srclang="es" label="Español" default />\n</video>',
      rootCauseKey: 'media-captions-autoplay',
      recommendation: 'Añadir pistas <track kind="captions">, transcripción y desactivar autoplay con sonido.',
      effort: 'medium',
      status: 'open',
      createdAt: now,
    });
  }

  if (!rendered.telemetry.prefersReducedMotionCss && rendered.telemetry.longAnimationsCount > 0) {
    findings.push({
      id: `rneuro-motion-${findings.length + 1}`,
      auditId: params.auditId,
      source: 'rendered-browser',
      classification: 'measured',
      category: 'operable',
      universalDimension: 'neurological',
      evidenceStatus: 'confirmed-measurable',
      responsibleRole: 'developer',
      title: 'Animaciones largas detectadas sin regla @media (prefers-reduced-motion)',
      description: `Se observaron ${rendered.telemetry.longAnimationsCount} animaciones activas > 5s o infinitas sin consulta prefers-reduced-motion accesible.`,
      severity: 'moderate',
      confidence: 'medium',
      verification: 'automated',
      standardReferences: ['wcag-2-2', 'w3c-coga'],
      pageUrl: rendered.finalUrl,
      codeSuggestion: '@media (prefers-reduced-motion: reduce) {\n  *, *::before, *::after { animation-duration: 0.001ms !important; transition-duration: 0.001ms !important; }\n}',
      rootCauseKey: 'reduced-motion-missing',
      recommendation: 'Respetar la preferencia del sistema operacional de movimiento reducido.',
      effort: 'low',
      status: 'open',
      createdAt: now,
    });
  }

  // 7. Accessibility Overlay Widget Warning (honest technical notice)
  if (rendered.overlayWidgetDetected) {
    findings.push({
      id: `rgov-overlay-${findings.length + 1}`,
      auditId: params.auditId,
      source: 'rendered-browser',
      classification: 'deterministic-automated',
      category: 'governance',
      universalDimension: 'standards',
      evidenceStatus: 'expert-review-required',
      responsibleRole: 'management',
      title: `Script de widget/overlay detectado en la página (${rendered.overlayWidgetDetected})`,
      description: 'Las barras superpuestas de terceros no corrigen defectos subyacentes de estructura HTML, foco real o lenguaje administrativo y no garantizan conformidad legal WCAG/EAA.',
      severity: 'info',
      confidence: 'high',
      verification: 'manual-required',
      standardReferences: ['wcag-2-2', 'ley-11-2023', 'rd-707-2026'],
      pageUrl: rendered.finalUrl,
      rootCauseKey: 'overlay-widget-present',
      recommendation: 'Corregir directamente las barreras en el código fuente y contenido; no sustituir auditorías técnicas por un overlay.',
      effort: 'high',
      status: 'needs-review',
      createdAt: now,
    });
  }

  // 8. Language + optional Gemini semantic pragmatic/intercultural screening
  const { languageSummary, langFindings } = normalizeLanguageAndPragmatics(
    rendered.visibleText,
    rendered.documentLanguage,
    params.auditId,
    now,
    rendered.finalUrl
  );
  findings.push(...langFindings);

  const semantic = await runSemanticPragmaticAnalysis({ text: rendered.visibleText });
  if (semantic.usedAi) {
    languageSummary.neurodiversityFindings = [
      ...(languageSummary.neurodiversityFindings ?? []),
      ...semantic.pragmaticIssues,
    ].slice(0, 8);
    languageSummary.interculturalFindings = [
      ...(languageSummary.interculturalFindings ?? []),
      ...semantic.interculturalIssues,
    ].slice(0, 8);
  }

  const journeySummary = params.journeyType
    ? buildJourneySummary($, rendered.visibleText, params.journeyType, rendered.telemetry.unlabelledFormsCount)
    : undefined;
  const employmentSummary = params.includeEmployment
    ? analyseEmploymentPostingDeterministically(rendered.visibleText)
    : undefined;

  const criticalCount = findings.filter((f) => f.severity === 'critical').length;
  const seriousCount = findings.filter((f) => f.severity === 'serious').length;
  const socialScore = Math.max(12, Math.min(96, 96 - criticalCount * 20 - seriousCount * 11 - findings.length * 3));
  const kb = rendered.bytesEstimated / 1024;
  const envScore = Math.max(20, Math.min(95, Math.round(95 - kb / 35 - assets.externalScriptsCount * 2)));
  const govFindings = findings.filter((f) => f.category === 'governance').length;
  const govScore = govFindings === 0 ? null : Math.max(35, 80 - govFindings * 15);

  const metrics: ComprensiaMetric[] = [
    {
      id: 'm-env-rendered',
      dimension: 'E',
      name: 'Transferencia aproximada observada en Chromium y scripts',
      description: 'Bytes observados durante la carga inicial renderizada',
      value: Number(kb.toFixed(1)),
      unit: 'KB',
      normalizedScore: envScore,
      weight: 1,
      evidenceCoverage: 72,
      confidence: 'high',
      source: 'measured',
      methodologyVersion: 'comprensia-index-v1.0-experimental',
    },
    {
      id: 'm-soc-rendered',
      dimension: 'S',
      name: 'Barreras renderizadas (axe-core completo, contraste CSS, teclado, móvil)',
      description: 'Inspección directa en Chromium sin cabeza con SSRF Fetch interception',
      value: findings.filter((f) => f.category !== 'sustainability' && f.category !== 'governance').length,
      unit: 'hallazgos',
      normalizedScore: socialScore,
      weight: 1,
      evidenceCoverage: 78,
      confidence: 'high',
      source: 'measured',
      methodologyVersion: 'comprensia-index-v1.0-experimental',
      critical: criticalCount > 0,
    },
    {
      id: 'm-gov-rendered',
      dimension: 'G',
      name: 'Transparencia y ausencia de sustitución por overlay',
      description:
        govScore === null
          ? 'Se requiere revisión humana de privacidad, cookies y condiciones de baja'
          : 'Señales detectadas en DOM renderizado; confirmar manualmente',
      value: govFindings,
      unit: 'alertas',
      normalizedScore: govScore,
      weight: 1,
      evidenceCoverage: govScore === null ? 25 : 48,
      confidence: 'low',
      source: 'deterministic',
      methodologyVersion: 'comprensia-index-v1.0-experimental',
    },
  ];

  const dimensions = buildExplainableDimensions({
    findings,
    renderedTelemetry: rendered.telemetry,
    interculturalCount: languageSummary.interculturalFindings?.length ?? 0,
    neurodiversityCount: languageSummary.neurodiversityFindings?.length ?? 0,
    mode: 'rendered',
  });

  const audit: Audit = {
    id: params.auditId,
    projectId: params.projectId,
    targetUrl: rendered.finalUrl,
    pageTitle: rendered.pageTitle,
    documentLanguage: rendered.documentLanguage,
    scopeLabel: 'Auditoría en navegador renderizado real (1 URL · desktop 1280px + reflow móvil 390px)',
    mode: 'rendered',
    status: 'completed',
    startedAt,
    completedAt: now,
    findings,
    coverage: {
      automatedChecksRun: [
        `axe-core v${axe.version} en DOM renderizado con contraste`,
        `Contraste CSS computado en nodos visibles (${rendered.telemetry.contrastFailuresMeasured.length} fallo(s) medido(s))`,
        `Recorrido Tab de teclado (${rendered.telemetry.keyboardTabStops} paradas) y tamaños táctiles (< 24 px)`,
        `Reflow móvil a 390 px (desbordamiento: ${rendered.telemetry.mobileOverflowPx} px) + captura viewport`,
        'Subtítulos multimedia, autoplay y @media (prefers-reduced-motion)',
        'Métricas lingüísticas descriptivas + Fernández-Huerta/INFLESZ (si >= 40 palabras)',
      ],
      manualReviewRequired: [
        'Comprobación presencial con lector de pantalla (NVDA / VoiceOver / TalkBack)',
        'Evaluación humana de textos complejos, avisos de privacidad y equivalencia jurídica',
        'Validación con usuarios reales si se elabora versión en Lectura Fácil',
      ],
      notEvaluated: [
        'Flujos protegidos por autenticación, correo o pago real',
        'Páginas secundarias no visitadas en esta sesión única',
        'Certificación legal formal',
      ],
      coveragePercent: 74,
    },
    assets,
    languageSummary,
    comprensiaIndex: calculateComprensiaIndex(metrics, findings),
    dimensions,
    renderedTelemetry: rendered.telemetry,
    screenshotDataUrl: rendered.screenshotDataUrl,
    pagesAudited: [
      {
        url: rendered.finalUrl,
        title: rendered.pageTitle,
        bytes: rendered.bytesEstimated,
        findingsCount: findings.length,
      },
    ],
    rootCauses: groupFindingsByRootCause(findings),
    journeySummary,
    employmentSummary,
    environment: {
      engineVersion: 'comprensia-chromium-cdp-1.5',
      axeVersion: axe.version,
      methodologyVersion: 'comprensia-index-v1.0-experimental',
      mode: 'rendered',
      stateLabel: 'Live analysis',
      aiUsed: semantic.usedAi,
      aiModel: semantic.model,
      browserEngine: 'Chromium Headless Shell (CDP)',
    },
    limitations: [
      ...(rendered.blockedSubresources > 0
        ? [`Se bloquearon ${rendered.blockedSubresources} subrecurso(s) por política SSRF o red privada.`]
        : []),
      'Los resultados automatizados cubren barreras medibles en esta carga de página; las interacciones tras login y pruebas con personas reales exigen evaluación humana.',
    ],
  };

  return { audit, discoveredLinks: rendered.discoveredLinks };
}

export async function analyzeUrlSmart(params: {
  auditId: string;
  url: string;
  requestedMode: 'rendered' | 'static' | 'multi-page';
  maxPages?: number;
  journeyType?: JourneyAuditSummary['journeyType'];
  includeEmployment?: boolean;
  projectId?: string;
  allowExactLocalOrigin?: string;
}): Promise<Audit> {
  if (params.requestedMode === 'rendered') {
    try {
      const { audit } = await analyzeRenderedUrl({
        auditId: params.auditId,
        targetUrl: params.url,
        allowExactLocalOrigin: params.allowExactLocalOrigin,
        journeyType: params.journeyType,
        includeEmployment: params.includeEmployment,
        projectId: params.projectId,
      });
      return audit;
    } catch (err) {
      if (!(err instanceof BrowserUnavailableError)) {
        throw err;
      }
      // Graceful fallback to static fetch only if Chromium binary is unavailable in environment
      const fetched = await safeFetchPublicHtml(params.url);
      const fallback = await analyzeHtmlDeterministically({
        auditId: params.auditId,
        targetUrl: fetched.finalUrl,
        html: fetched.html,
        bytesReceived: fetched.bytesReceived,
        mode: 'static',
        stateLabel: 'Live analysis',
        journeyType: params.journeyType,
        includeEmployment: params.includeEmployment,
        projectId: params.projectId,
      });
      fallback.limitations.unshift(
        `Chromium headless no disponible en este entorno (${err.message}); ejecutado análisis HTML estático.`
      );
      return fallback;
    }
  }

  if (params.requestedMode === 'multi-page') {
    const cap = Math.max(2, Math.min(params.maxPages ?? 3, 4));
    const firstFetch = await safeFetchPublicHtml(params.url);
    const primaryAudit = await analyzeHtmlDeterministically({
      auditId: params.auditId,
      targetUrl: firstFetch.finalUrl,
      html: firstFetch.html,
      bytesReceived: firstFetch.bytesReceived,
      mode: 'static',
      stateLabel: 'Live analysis',
      journeyType: params.journeyType,
      includeEmployment: params.includeEmployment,
      projectId: params.projectId,
    });

    const $ = cheerio.load(firstFetch.html);
    const origin = new URL(firstFetch.finalUrl).origin;
    const candidateLinks = Array.from(
      new Set(
        $('a[href]')
          .toArray()
          .map((a) => {
            try {
              const u = new URL($(a).attr('href') || '', firstFetch.finalUrl);
              return u.origin === origin && u.toString().split('#')[0] !== firstFetch.finalUrl
                ? u.toString().split('#')[0]
                : null;
            } catch {
              return null;
            }
          })
          .filter(Boolean) as string[]
      )
    ).slice(0, cap - 1);

    const allFindings = [...primaryAudit.findings];
    const pagesAudited = [...(primaryAudit.pagesAudited ?? [])];

    for (const subUrl of candidateLinks) {
      try {
        const subFetch = await safeFetchPublicHtml(subUrl, { timeoutMs: 5000 });
        const subAudit = await analyzeHtmlDeterministically({
          auditId: params.auditId,
          targetUrl: subFetch.finalUrl,
          html: subFetch.html,
          bytesReceived: subFetch.bytesReceived,
          mode: 'static',
          stateLabel: 'Live analysis',
        });
        pagesAudited.push({
          url: subAudit.targetUrl,
          title: subAudit.pageTitle,
          bytes: subFetch.bytesReceived,
          findingsCount: subAudit.findings.length,
        });
        for (const f of subAudit.findings) {
          allFindings.push({ ...f, id: `${f.id}-p${pagesAudited.length}` });
        }
      } catch {
        // Ignore individual secondary page failures while reporting audited pages accurately
      }
    }

    primaryAudit.mode = 'multi-page';
    primaryAudit.environment.mode = 'multi-page';
    primaryAudit.scopeLabel = `Rastreo acotado del mismo origen (${pagesAudited.length} página(s) HTML analizadas)`;
    primaryAudit.findings = allFindings;
    primaryAudit.pagesAudited = pagesAudited;
    primaryAudit.rootCauses = groupFindingsByRootCause(allFindings);
    primaryAudit.dimensions = buildExplainableDimensions({
      findings: allFindings,
      interculturalCount: primaryAudit.languageSummary.interculturalFindings?.length ?? 0,
      neurodiversityCount: primaryAudit.languageSummary.neurodiversityFindings?.length ?? 0,
      mode: 'multi-page',
    });
    return primaryAudit;
  }

  const fetched = await safeFetchPublicHtml(params.url);
  return analyzeHtmlDeterministically({
    auditId: params.auditId,
    targetUrl: fetched.finalUrl,
    html: fetched.html,
    bytesReceived: fetched.bytesReceived,
    mode: 'static',
    stateLabel: 'Live analysis',
    journeyType: params.journeyType,
    includeEmployment: params.includeEmployment,
    projectId: params.projectId,
  });
}
