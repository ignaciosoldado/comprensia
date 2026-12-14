export type LocaleCode =
  | 'es' | 'en' | 'fr' | 'de' | 'it' | 'pt'
  | 'bg' | 'hr' | 'cs' | 'da' | 'nl' | 'et'
  | 'fi' | 'el' | 'hu' | 'ga' | 'lv' | 'lt'
  | 'mt' | 'pl' | 'ro' | 'sk' | 'sl' | 'sv'
  | 'ca' | 'gl' | 'eu';

export type TranslationQAStatus =
  | 'human-reviewed'
  | 'machine-generated-pending-review'
  | 'partial';

export type ResultClassification =
  | 'measured'
  | 'deterministic-automated'
  | 'ai-assisted'
  | 'estimated'
  | 'manually-confirmed'
  | 'user-reported'
  | 'pending-human-review'
  | 'unsupported-in-environment';

export type UniversalDimension =
  | 'visual'
  | 'auditory'
  | 'motor'
  | 'neurological'
  | 'cognitive'
  | 'linguistic'
  | 'intercultural'
  | 'functional'
  | 'technical'
  | 'standards';

export type ResponsibleRole =
  | 'developer'
  | 'designer'
  | 'copywriter'
  | 'translator'
  | 'legal'
  | 'hr'
  | 'customer-service'
  | 'accessibility'
  | 'management';

export type EvidenceStatusLabel =
  | 'confirmed-measurable'
  | 'ai-suspected'
  | 'expert-review-required'
  | 'user-testing-required'
  | 'passed-criterion'
  | 'not-tested'
  | 'not-applicable'
  | 'blocked';

export interface StandardReference {
  id: string;
  title: string;
  issuer: string;
  jurisdiction?: string;
  type:
    | 'law'
    | 'regulation'
    | 'directive'
    | 'standard'
    | 'technical-standard'
    | 'guideline'
    | 'draft-guideline'
    | 'methodology';
  version?: string;
  publicationDate?: string;
  effectiveDate?: string;
  url: string;
  applicabilityNotes: string;
  lastVerified: string;
}

export interface Evidence {
  id: string;
  type:
    | 'dom'
    | 'screenshot'
    | 'metric'
    | 'network'
    | 'text'
    | 'manual-note'
    | 'user-test';
  value: string;
  source: string;
  capturedAt: string;
  reproducible: boolean;
}

export interface AuditFinding {
  id: string;
  auditId: string;
  source: 'axe' | 'lighthouse' | 'claritas-rule' | 'rendered-browser' | 'ai-assisted' | 'manual';
  classification: ResultClassification;
  category:
    | 'perceivable'
    | 'operable'
    | 'understandable'
    | 'robust'
    | 'language'
    | 'sustainability'
    | 'governance';
  universalDimension?: UniversalDimension;
  evidenceStatus?: EvidenceStatusLabel;
  responsibleRole?: ResponsibleRole;
  title: string;
  description: string;
  severity: 'critical' | 'serious' | 'moderate' | 'minor' | 'info';
  confidence: 'high' | 'medium' | 'low';
  verification:
    | 'automated'
    | 'assisted'
    | 'manual-required'
    | 'manual-confirmed';
  standardReferences: string[];
  pageUrl?: string;
  selector?: string;
  htmlSnippet?: string;
  originalValue?: string;
  suggestedAlternative?: string;
  rootCauseKey?: string;
  evidence?: Evidence[];
  affectedUsers?: string[];
  recommendation: string;
  codeSuggestion?: string;
  effort: 'low' | 'medium' | 'high';
  status: 'open' | 'accepted' | 'fixed' | 'dismissed' | 'needs-review';
  createdAt: string;
}

export interface AuditCoverage {
  automatedChecksRun: string[];
  manualReviewRequired: string[];
  notEvaluated: string[];
  coveragePercent: number;
}

export type ComprensiaDimension = 'E' | 'S' | 'G';

export interface ComprensiaMetric {
  id: string;
  dimension: ComprensiaDimension;
  name: string;
  description: string;
  value: number | null;
  unit?: string;
  normalizedScore: number | null;
  weight: number;
  evidenceCoverage: number;
  confidence: 'high' | 'medium' | 'low';
  source: 'measured' | 'deterministic' | 'ai-assisted' | 'manual';
  methodologyVersion: string;
  critical?: boolean;
}

export interface ComprensiaScore {
  dimension: ComprensiaDimension;
  score: number | null;
  coverage: number;
  metrics: ComprensiaMetric[];
  blockers: AuditFinding[];
}

export interface ComprensiaIndex {
  methodologyVersion: string;
  environmental: ComprensiaScore;
  social: ComprensiaScore;
  governance: ComprensiaScore;
  overall: number | null;
  overallCoverage: number;
  statusMessage: string;
  weighting: {
    environmental: number;
    social: number;
    governance: number;
  };
}

export interface AssetBreakdown {
  totalTransferBytes: number;
  htmlBytes: number;
  inlineCssBytes: number;
  inlineScriptBytes: number;
  externalScriptsCount: number;
  externalStylesheetsCount: number;
  imagesCount: number;
  imagesWithoutAlt: number;
  fontsReferencedCount: number;
}

export interface PragmaticAmbiguityItem {
  id: string;
  originalExpression: string;
  location: string;
  intendedMeaningInterpretation: string;
  alternativeInterpretations: string[];
  potentialBarrier: string;
  suggestedFormulation: string;
  requiresAuthorClarification: boolean;
  detectionMethod: 'deterministic-rule' | 'ai-assisted';
  principleRef: string;
}

export interface InterculturalFinding {
  id: string;
  originalExpression: string;
  location: string;
  category:
    | 'regional-idiom'
    | 'ambiguous-date'
    | 'local-institutional-term'
    | 'cultural-assumption'
    | 'currency-unit'
    | 'unexplained-acronym';
  marketScope: string;
  issueExplanation: string;
  neutralAlternative: string;
  contextualExplanationOption: string;
  detectionMethod: 'deterministic-rule' | 'ai-assisted';
}

export interface LanguageAnalysisResult {
  detectedLanguage: string;
  wordCount: number;
  sentenceCount: number;
  paragraphCount: number;
  avgWordsPerSentence: number;
  longSentencesCount: number;
  complexTerms: string[];
  unexplainedAcronyms: string[];
  bureaucraticPhrases: string[];
  passiveHeuristics: string[];
  nominalizationsCount?: number;
  doubleNegativesCount?: number;
  fernandezHuertaScore?: number | null;
  infleszLevel?: string | null;
  highStakesDetected: boolean;
  highStakesSignals: string[];
  neurodiversityFindings?: PragmaticAmbiguityItem[];
  interculturalFindings?: InterculturalFinding[];
  invariants: {
    numbers: string[];
    dates: string[];
    negations: string[];
    conditions: string[];
  };
  limitations: string[];
}

export interface RenderedBrowserTelemetry {
  viewportWidth: number;
  mobileWidth: number;
  mobileOverflowPx: number;
  interactiveTargetsCount: number;
  undersizedTargetsCount: number;
  undersizedTargetSamples: Array<{ selector: string; text: string; width: number; height: number }>;
  keyboardTabStops: number;
  potentialKeyboardTrap: boolean;
  focusMissingCount: number;
  prefersReducedMotionCss: boolean;
  longAnimationsCount: number;
  audioVideoCount: number;
  mediaWithoutCaptionsCount: number;
  autoplayMediaCount: number;
  contrastFailuresMeasured: Array<{
    selector: string;
    textSample: string;
    fgHex: string;
    bgHex: string;
    ratio: number;
    requiredRatio: number;
    suggestedFg: string;
  }>;
  accessibilityWidgetDetected?: string | null;
  navigationLinksCount: number;
  formsCount: number;
  unlabelledFormsCount: number;
}

export interface DimensionAssessment {
  dimension: UniversalDimension;
  label: string;
  confirmedBarriers: number;
  potentialBarriers: number;
  criticalBlockers: number;
  testedRequirements: number;
  untestedRequirements: number;
  evidenceQuality: 'high' | 'medium' | 'low' | 'none';
  nextActions: string[];
}

export interface JourneyAuditSummary {
  journeyType:
    | 'general'
    | 'contact'
    | 'appointment'
    | 'purchase-checkout'
    | 'cancellation'
    | 'job-application'
    | 'consent-privacy';
  estimatedSteps: number;
  decisionsRequired: number;
  blockingControlsCount: number;
  unclearInstructionsCount: number;
  potentialAbandonmentRisks: string[];
  nonTransactionalNotice: string;
}

export interface EmploymentInclusionSummary {
  isRecruitmentPage: boolean;
  exclusionaryTermsFound: string[];
  accommodationMentioned: boolean;
  alternativeChannelMentioned: boolean;
  timeLimitWarnings: string[];
  mandatoryMediaRisks: string[];
  hrRecommendations: string[];
  nonProfilingNotice: string;
}

export interface AuditEnvironment {
  engineVersion: string;
  axeVersion?: string;
  methodologyVersion: string;
  mode: 'static' | 'rendered' | 'multi-page' | 'uploaded-html' | 'local-fixture';
  stateLabel: 'Live analysis' | 'Cached prior analysis' | 'Local demo fixture' | 'Uploaded document analysis';
  aiUsed: boolean;
  aiModel?: string;
  browserEngine?: string;
}

export interface Audit {
  id: string;
  projectId?: string;
  targetUrl: string;
  pageTitle: string;
  documentLanguage: string | null;
  scopeLabel: string;
  mode: 'static' | 'rendered' | 'multi-page' | 'uploaded-html' | 'local-fixture';
  status: 'completed' | 'partial' | 'failed';
  startedAt: string;
  completedAt: string;
  findings: AuditFinding[];
  coverage: AuditCoverage;
  assets: AssetBreakdown;
  languageSummary: LanguageAnalysisResult;
  comprensiaIndex: ComprensiaIndex;
  dimensions?: DimensionAssessment[];
  renderedTelemetry?: RenderedBrowserTelemetry;
  screenshotDataUrl?: string;
  pagesAudited?: Array<{ url: string; title: string; bytes: number; findingsCount: number }>;
  rootCauses?: Array<{ key: string; label: string; count: number; urls: string[] }>;
  journeySummary?: JourneyAuditSummary;
  employmentSummary?: EmploymentInclusionSummary;
  environment: AuditEnvironment;
  limitations: string[];
}

export interface Project {
  id: string;
  name: string;
  baseUrl: string;
  sector: string;
  createdAt: string;
  auditIds: string[];
}

export interface AuditComparison {
  beforeAuditId: string;
  afterAuditId: string;
  beforeUrl: string;
  afterUrl: string;
  resolvedCount: number;
  persistingCount: number;
  newRegressionCount: number;
  resolvedTitles: string[];
  newRegressionTitles: string[];
  bytesDelta: number;
  wordsPerSentenceDelta: number;
}

export type RewriteMode =
  | 'correction'
  | 'clear'
  | 'plain'
  | 'easy-language'
  | 'easy-read-draft'
  | 'literal-unambiguous'
  | 'intercultural'
  | 'professional'
  | 'administrative'
  | 'consumer'
  | 'educational'
  | 'specialist-explained';

export interface LanguageRewriteChange {
  original: string;
  replacement: string;
  reason: string;
  category: string;
  confidence: 'high' | 'medium' | 'low';
  semanticRisk: 'low' | 'medium' | 'high';
}

export interface LanguageRewrite {
  sourceLanguage: string;
  targetLanguage: string;
  targetMarket?: string;
  mode: RewriteMode;
  originalText: string;
  revisedText: string;
  changes: LanguageRewriteChange[];
  terminologyWarnings: string[];
  meaningPreservationWarnings: string[];
  humanReviewRequired: boolean;
  limitations: string[];
  aiMetadata: {
    usedAi: boolean;
    model?: string;
    promptVersion?: string;
    fallbackReason?: string;
    latencyMs: number;
  };
}

export interface UserTest {
  id: string;
  projectId: string;
  task: string;
  audienceDescription: string;
  participantCount: number;
  methodology: string;
  beforeVersion?: string;
  afterVersion?: string;
  completionRate?: number;
  medianCompletionTime?: number;
  comprehensionScore?: number;
  notes: string[];
  consentRecorded: boolean;
  anonymised: boolean;
  createdAt?: string;
}

export interface PilotSubmission {
  id: string;
  organisation: string;
  name: string;
  workEmail: string;
  role: string;
  website: string;
  organisationType: string;
  principalChallenge: string;
  estimatedSize: string;
  preferredLanguage: string;
  message?: string;
  privacyConsent: boolean;
  createdAt: string;
}

export interface ApiError {
  code: string;
  message: string;
  userMessage: string;
  retryable: boolean;
  requestId: string;
}
