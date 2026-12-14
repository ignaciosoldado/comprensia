import type {
  Audit,
  AuditComparison,
  AuditFinding,
  DimensionAssessment,
  RenderedBrowserTelemetry,
  UniversalDimension,
} from './types';

const DIMENSION_LABELS: Record<UniversalDimension, string> = {
  visual: '1. Accesibilidad visual',
  auditory: '2. Accesibilidad auditiva',
  motor: '3. Física y motriz',
  neurological: '4. Neurológica y sensorial',
  cognitive: '5. Cognitiva e intelectual',
  linguistic: '6. Lingüística y claridad',
  intercultural: '7. Intercultural y regional',
  functional: '8. Funcional / Tareas reales',
  technical: '9. Robustez técnica y DOM',
  standards: '10. Cobertura normativa',
};

export function inferUniversalDimension(f: AuditFinding): UniversalDimension {
  if (f.universalDimension) return f.universalDimension;
  if (f.category === 'language') return 'linguistic';
  if (f.category === 'governance') return 'cognitive';
  if (f.category === 'robust') return 'technical';
  if (f.category === 'understandable') return 'cognitive';
  if (f.category === 'operable') return 'motor';
  return 'visual';
}

export function buildExplainableDimensions(params: {
  findings: AuditFinding[];
  renderedTelemetry?: RenderedBrowserTelemetry;
  interculturalCount: number;
  neurodiversityCount: number;
  mode: Audit['mode'];
}): DimensionAssessment[] {
  const { findings, renderedTelemetry, interculturalCount, neurodiversityCount, mode } = params;
  const isRendered = mode === 'rendered';

  const makeDim = (
    dim: UniversalDimension,
    extra: {
      confirmed: number;
      potential: number;
      tested: number;
      untested: number;
      quality: DimensionAssessment['evidenceQuality'];
      nextActions: string[];
    }
  ): DimensionAssessment => {
    const dimFindings = findings.filter((f) => inferUniversalDimension(f) === dim);
    const confirmedFromFindings = dimFindings.filter(
      (f) => f.classification === 'measured' || f.classification === 'deterministic-automated'
    ).length;
    const potentialFromFindings = dimFindings.filter(
      (f) => f.classification === 'pending-human-review' || f.classification === 'ai-assisted'
    ).length;
    const criticalBlockers = dimFindings.filter((f) => f.severity === 'critical').length;

    return {
      dimension: dim,
      label: DIMENSION_LABELS[dim],
      confirmedBarriers: confirmedFromFindings + extra.confirmed,
      potentialBarriers: potentialFromFindings + extra.potential,
      criticalBlockers,
      testedRequirements: extra.tested,
      untestedRequirements: extra.untested,
      evidenceQuality: extra.quality,
      nextActions: extra.nextActions,
    };
  };

  return [
    makeDim('visual', {
      confirmed: renderedTelemetry?.contrastFailuresMeasured.length ?? 0,
      potential: 0,
      tested: isRendered ? 8 : 3,
      untested: isRendered ? 4 : 9,
      quality: isRendered ? 'high' : 'medium',
      nextActions: isRendered
        ? ['Corregir los pares de color por debajo de WCAG 4,5:1 y verificar zoom al 200% en navegador.']
        : ['Ejecutar modo navegador renderizado para medir contraste CSS real y orden de lectura visual.'],
    }),
    makeDim('auditory', {
      confirmed: renderedTelemetry?.mediaWithoutCaptionsCount ?? 0,
      potential: 0,
      tested: isRendered ? 3 : 1,
      untested: 4,
      quality: (renderedTelemetry?.audioVideoCount ?? 0) > 0 ? 'medium' : 'low',
      nextActions: [
        'Verificar manualmente exactitud, sincronización de subtítulos y presencia de transcripción textual.',
      ],
    }),
    makeDim('motor', {
      confirmed: renderedTelemetry
        ? (renderedTelemetry.undersizedTargetsCount > 0 ? 1 : 0) +
          (renderedTelemetry.potentialKeyboardTrap ? 1 : 0)
        : 0,
      potential: 0,
      tested: isRendered ? 5 : 2,
      untested: isRendered ? 4 : 7,
      quality: isRendered ? 'high' : 'low',
      nextActions: [
        'Asegurar objetivos táctiles ≥ 24×24 px (recomendado 44×44 px) y recorrido completo sin ratón.',
      ],
    }),
    makeDim('neurological', {
      confirmed: renderedTelemetry?.autoplayMediaCount ?? 0,
      potential: renderedTelemetry && !renderedTelemetry.prefersReducedMotionCss ? 1 : 0,
      tested: isRendered ? 3 : 1,
      untested: 4,
      quality: isRendered ? 'medium' : 'low',
      nextActions: [
        'Respetar @media (prefers-reduced-motion: reduce) y evitar animaciones automáticas > 5s.',
      ],
    }),
    makeDim('cognitive', {
      confirmed: 0,
      potential: neurodiversityCount,
      tested: 4,
      untested: 6,
      quality: 'medium',
      nextActions: [
        'Confirmar plazos explícitos con el autor responsable y reducir pasos o decisiones ambiguas.',
      ],
    }),
    makeDim('linguistic', {
      confirmed: 0,
      potential: 0,
      tested: 6,
      untested: 3,
      quality: 'high',
      nextActions: [
        'Aplicar lenguaje claro (ISO 24495-1) preservando cifras, fechas y requisitos legales.',
      ],
    }),
    makeDim('intercultural', {
      confirmed: 0,
      potential: interculturalCount,
      tested: 3,
      untested: 4,
      quality: interculturalCount > 0 ? 'medium' : 'low',
      nextActions: [
        'Aclarar siglas locales y formatos numéricos de fecha ambiguos mediante explicación contextual.',
      ],
    }),
    makeDim('functional', {
      confirmed: renderedTelemetry?.unlabelledFormsCount ?? 0,
      potential: 0,
      tested: isRendered ? 4 : 2,
      untested: 5,
      quality: 'medium',
      nextActions: [
        'Probar la tarea crítica de extremo a extremo sin enviar datos reales ni depender de pistas visuales.',
      ],
    }),
    makeDim('technical', {
      confirmed: 0,
      potential: 0,
      tested: 5,
      untested: 2,
      quality: 'high',
      nextActions: [
        'Corregir errores de axe-core (atributos ARIA, landmarks HTML5 y etiquetas de formulario).',
      ],
    }),
    makeDim('standards', {
      confirmed: 0,
      potential: 0,
      tested: 3,
      untested: 5,
      quality: 'medium',
      nextActions: [
        'Validar con evaluación experta y pruebas con personas reales antes de emitir declaración WCAG / RD 707/2026.',
      ],
    }),
  ];
}

export function groupFindingsByRootCause(
  findings: AuditFinding[]
): Array<{ key: string; label: string; count: number; urls: string[] }> {
  const map = new Map<string, { label: string; count: number; urls: Set<string> }>();
  for (const f of findings) {
    const key = f.rootCauseKey || f.title.replace(/\(\d+\s*elementos?\)/i, '').trim().slice(0, 64);
    const existing = map.get(key);
    if (existing) {
      existing.count++;
      if (f.pageUrl) existing.urls.add(f.pageUrl);
    } else {
      map.set(key, {
        label: key,
        count: 1,
        urls: new Set(f.pageUrl ? [f.pageUrl] : []),
      });
    }
  }
  return Array.from(map.entries())
    .map(([key, val]) => ({
      key,
      label: val.label,
      count: val.count,
      urls: Array.from(val.urls),
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 12);
}

export function compareAudits(before: Audit, after: Audit): AuditComparison {
  const normalizeTitle = (t: string) => t.replace(/\(\d+.*?\)/g, '').trim().toLowerCase();
  const beforeMap = new Map<string, string>();
  const afterMap = new Map<string, string>();

  for (const f of before.findings) {
    beforeMap.set(normalizeTitle(f.title), f.title);
  }
  for (const f of after.findings) {
    afterMap.set(normalizeTitle(f.title), f.title);
  }

  const resolvedTitles: string[] = [];
  const persistingTitles: string[] = [];
  const newRegressionTitles: string[] = [];

  for (const [k, orig] of beforeMap.entries()) {
    if (afterMap.has(k)) {
      persistingTitles.push(orig);
    } else {
      resolvedTitles.push(orig);
    }
  }
  for (const [k, orig] of afterMap.entries()) {
    if (!beforeMap.has(k)) {
      newRegressionTitles.push(orig);
    }
  }

  return {
    beforeAuditId: before.id,
    afterAuditId: after.id,
    beforeUrl: before.targetUrl,
    afterUrl: after.targetUrl,
    resolvedCount: resolvedTitles.length,
    persistingCount: persistingTitles.length,
    newRegressionCount: newRegressionTitles.length,
    resolvedTitles,
    newRegressionTitles,
    bytesDelta: after.assets.totalTransferBytes - before.assets.totalTransferBytes,
    wordsPerSentenceDelta: Number(
      (after.languageSummary.avgWordsPerSentence - before.languageSummary.avgWordsPerSentence).toFixed(1)
    ),
  };
}
