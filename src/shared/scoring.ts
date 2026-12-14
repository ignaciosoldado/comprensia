import type {
  AuditFinding,
  ComprensiaDimension,
  ComprensiaIndex,
  ComprensiaMetric,
  ComprensiaScore,
} from './types';

export const METHODOLOGY_VERSION = 'comprensia-index-v1.0-experimental';

export const DEFAULT_WEIGHTING = {
  environmental: 0.2,
  social: 0.5,
  governance: 0.3,
} as const;

export const MIN_DIMENSION_COVERAGE = 40;
export const MIN_OVERALL_COVERAGE = 40;

function computeDimensionScore(
  dimension: ComprensiaDimension,
  metrics: ComprensiaMetric[],
  findings: AuditFinding[]
): ComprensiaScore {
  const dimMetrics = metrics.filter((m) => m.dimension === dimension);
  const blockers = findings.filter(
    (f) =>
      f.severity === 'critical' &&
      ((dimension === 'E' && f.category === 'sustainability') ||
        (dimension === 'G' && f.category === 'governance') ||
        (dimension === 'S' &&
          ['perceivable', 'operable', 'understandable', 'robust', 'language'].includes(f.category)))
  );

  if (dimMetrics.length === 0) {
    return {
      dimension,
      score: null,
      coverage: 0,
      metrics: [],
      blockers,
    };
  }

  const totalWeight = dimMetrics.reduce((acc, m) => acc + m.weight, 0);
  const weightedCoverage =
    totalWeight > 0
      ? dimMetrics.reduce((acc, m) => acc + m.evidenceCoverage * m.weight, 0) / totalWeight
      : 0;

  const measuredMetrics = dimMetrics.filter(
    (m) => m.normalizedScore !== null && m.evidenceCoverage > 0
  );

  if (measuredMetrics.length === 0 || weightedCoverage < MIN_DIMENSION_COVERAGE) {
    return {
      dimension,
      score: null,
      coverage: Math.round(weightedCoverage),
      metrics: dimMetrics,
      blockers,
    };
  }

  const measuredWeight = measuredMetrics.reduce((acc, m) => acc + m.weight, 0);
  const rawScore =
    measuredWeight > 0
      ? measuredMetrics.reduce(
          (acc, m) => acc + (m.normalizedScore as number) * m.weight,
          0
        ) / measuredWeight
      : null;

  return {
    dimension,
    score: rawScore !== null ? Math.round(Math.max(0, Math.min(100, rawScore))) : null,
    coverage: Math.round(weightedCoverage),
    metrics: dimMetrics,
    blockers,
  };
}

export function calculateComprensiaIndex(
  metrics: ComprensiaMetric[],
  findings: AuditFinding[],
  weighting = DEFAULT_WEIGHTING
): ComprensiaIndex {
  const environmental = computeDimensionScore('E', metrics, findings);
  const social = computeDimensionScore('S', metrics, findings);
  const governance = computeDimensionScore('G', metrics, findings);

  const overallCoverage = Math.round(
    environmental.coverage * weighting.environmental +
      social.coverage * weighting.social +
      governance.coverage * weighting.governance
  );

  const allScoresAvailable =
    environmental.score !== null &&
    social.score !== null &&
    governance.score !== null &&
    overallCoverage >= MIN_OVERALL_COVERAGE;

  if (!allScoresAvailable) {
    return {
      methodologyVersion: METHODOLOGY_VERSION,
      environmental,
      social,
      governance,
      overall: null,
      overallCoverage,
      statusMessage: 'Overall score unavailable — insufficient evidence coverage.',
      weighting: { ...weighting },
    };
  }

  const overall = Math.round(
    (environmental.score as number) * weighting.environmental +
      (social.score as number) * weighting.social +
      (governance.score as number) * weighting.governance
  );

  const totalBlockers =
    environmental.blockers.length + social.blockers.length + governance.blockers.length;

  return {
    methodologyVersion: METHODOLOGY_VERSION,
    environmental,
    social,
    governance,
    overall,
    overallCoverage,
    statusMessage:
      totalBlockers > 0
        ? `Experimental weighted score (${overall}/100) — ${totalBlockers} critical blocker(s) require resolution.`
        : `Experimental weighted score (${overall}/100) — decision-support only, not a certification.`,
    weighting: { ...weighting },
  };
}

export interface TransferScenarioInput {
  monthlyPageviews: number;
  originalTransferBytes: number;
  improvedTransferBytes: number;
}

export interface TransferScenarioOutput {
  transferSavedPerVisitBytes: number;
  monthlyTransferSavedBytes: number;
  annualTransferSavedBytes: number;
  percentReduction: number;
  assumptions: string[];
}

export function calculateTransferScenario(
  input: TransferScenarioInput
): TransferScenarioOutput {
  const pageviews = Math.max(0, Math.round(input.monthlyPageviews));
  const orig = Math.max(0, input.originalTransferBytes);
  const impr = Math.max(0, input.improvedTransferBytes);

  const savedPerVisit = orig - impr;
  const monthlySaved = savedPerVisit * pageviews;
  const annualSaved = monthlySaved * 12;
  const percentReduction = orig > 0 ? Number(((savedPerVisit / orig) * 100).toFixed(1)) : 0;

  return {
    transferSavedPerVisitBytes: savedPerVisit,
    monthlyTransferSavedBytes: monthlySaved,
    annualTransferSavedBytes: annualSaved,
    percentReduction,
    assumptions: [
      'Assumes uniform page transfer across counted visits without caching variance.',
      'Represents transferred payload savings only; excludes server compute and embodied hardware.',
      'CO2 conversion is intentionally omitted unless an explicit verified grid-intensity methodology is selected.',
    ],
  };
}
