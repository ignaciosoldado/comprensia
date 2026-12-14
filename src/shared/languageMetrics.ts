import type {
  EmploymentInclusionSummary,
  InterculturalFinding,
  LanguageAnalysisResult,
  LanguageRewrite,
  LanguageRewriteChange,
  PragmaticAmbiguityItem,
  RewriteMode,
} from './types';

export interface LanguageMetricSpec {
  id: string;
  name: string;
  supportedLanguages: string[];
  method: string;
  minWords: number;
  limitations: string;
}

export const LANGUAGE_METRIC_REGISTRY: LanguageMetricSpec[] = [
  {
    id: 'word-sentence-length',
    name: 'Word & sentence length distribution',
    supportedLanguages: ['all-space-delimited'],
    method: 'Deterministic whitespace tokenization and sentence boundary segmentation (v1.0)',
    minWords: 15,
    limitations:
      'Descriptive structural proxy only; does not measure human comprehension, domain familiarity, or reading fluency.',
  },
  {
    id: 'fernandez-huerta-inflesz',
    name: 'Fernández-Huerta (1959) & INFLESZ (Barrio-Cantalejo, 2008)',
    supportedLanguages: ['es'],
    method: 'Spanish syllable-per-word and word-per-sentence validated readability indices (requires >= 40 words)',
    minWords: 40,
    limitations:
      'Surface-level difficulty indices validated for Spanish health/general prose; do not prove reader comprehension or legal clarity.',
  },
  {
    id: 'neurodiversity-pragmatic',
    name: 'Pragmatic ambiguity, vague timing & figurative language screening (AASPIRE / COGA)',
    supportedLanguages: ['es', 'en'],
    method: 'Deterministic pattern matching for unspecified timeframes, idioms, indirect instructions, and missing expectations',
    minWords: 3,
    limitations:
      'Flags candidate barriers requiring author confirmation; never invents undisclosed deadlines or legal terms.',
  },
  {
    id: 'intercultural-conventions',
    name: 'Intercultural conventions, regionalisms & ambiguous date/currency formats',
    supportedLanguages: ['es', 'en'],
    method: 'Deterministic detection of numeric date ambiguity, unexpanded national acronyms, and dialect-specific lexis',
    minWords: 3,
    limitations:
      'Distinguishes linguistic correctness from cross-regional clarity; contextual explanations preserve cultural identity.',
  },
  {
    id: 'high-stakes-invariants',
    name: 'High-stakes semantic invariant extraction',
    supportedLanguages: ['es', 'en', 'fr', 'de', 'it', 'pt'],
    method: 'Deterministic extraction of dates, amounts, deadlines, negations, and conditional connectors',
    minWords: 1,
    limitations:
      'Flags critical obligations for human verification; does not certify legal equivalence.',
  },
];

const ES_STOPWORDS = new Set([
  'de', 'la', 'el', 'en', 'y', 'a', 'los', 'las', 'que', 'del', 'para', 'con',
  'por', 'una', 'un', 'se', 'su', 'al', 'es', 'no', 'personas', 'mediante',
]);

const EN_STOPWORDS = new Set([
  'the', 'of', 'and', 'to', 'in', 'a', 'is', 'for', 'with', 'that', 'on', 'by',
  'be', 'are', 'not', 'from', 'or', 'as', 'this', 'must',
]);

const FR_STOPWORDS = new Set([
  'le', 'la', 'les', 'de', 'des', 'et', 'en', 'un', 'une', 'pour', 'dans', 'que', 'est', 'par',
]);

const DE_STOPWORDS = new Set([
  'der', 'die', 'das', 'und', 'in', 'den', 'von', 'zu', 'mit', 'für', 'ist', 'nicht', 'eine',
]);

export function detectTextLanguage(text: string): string {
  const words = text
    .toLowerCase()
    .split(/[^a-záéíóúüñàèìòùäößç]+/i)
    .filter(Boolean);
  if (words.length === 0) return 'unknown';

  const counts = { es: 0, en: 0, fr: 0, de: 0 };
  for (const w of words) {
    if (ES_STOPWORDS.has(w)) counts.es++;
    if (EN_STOPWORDS.has(w)) counts.en++;
    if (FR_STOPWORDS.has(w)) counts.fr++;
    if (DE_STOPWORDS.has(w)) counts.de++;
  }

  const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  if (sorted[0][1] === 0) return 'es';
  return sorted[0][0];
}

export function countSpanishSyllables(word: string): number {
  const clean = word.toLowerCase().replace(/[^a-záéíóúüñ]/g, '');
  if (!clean) return 0;
  // Approximate Spanish vowel-group counting accounting for strong vs weak vowels
  const groups = clean.match(/[aeiouáéíóúü]+/g);
  if (!groups) return 1;
  let syllables = 0;
  for (const g of groups) {
    // Hiatus of two strong/accented vowels splits syllable
    const strongSplit = g.replace(/([aeoáéóíú])([aeoáéóíú])/g, '$1|$2').split('|');
    syllables += strongSplit.length;
  }
  return Math.max(1, syllables);
}

export function computeSpanishReadability(
  words: string[],
  sentenceCount: number
): { fernandezHuertaScore: number | null; infleszLevel: string | null } {
  if (words.length < 40 || sentenceCount === 0) {
    return { fernandezHuertaScore: null, infleszLevel: null };
  }
  const totalSyllables = words.reduce((acc, w) => acc + countSpanishSyllables(w), 0);
  const P = totalSyllables / words.length; // mean syllables per word
  const F = words.length / sentenceCount; // mean words per sentence
  // Fernández-Huerta (1959): 206.84 - 60*P - 1.02*F
  const fh = Number(Math.max(0, Math.min(100, 206.84 - 60 * P - 1.02 * F)).toFixed(1));

  // INFLESZ (Barrio-Cantalejo 2008) scale thresholds:
  // <40 Muy difícil; 40-55 Algo difícil; 55-65 Normal; 65-80 Bastante fácil; >80 Muy fácil
  let infleszLevel = 'Normal (55–65)';
  if (fh < 40) infleszLevel = 'Muy difícil (< 40)';
  else if (fh < 55) infleszLevel = 'Algo difícil (40–55)';
  else if (fh < 65) infleszLevel = 'Normal (55–65)';
  else if (fh <= 80) infleszLevel = 'Bastante fácil (65–80)';
  else infleszLevel = 'Muy fácil (> 80)';

  return { fernandezHuertaScore: fh, infleszLevel };
}

const PRAGMATIC_PATTERNS: Array<{
  regex: RegExp;
  intended: string;
  alts: string[];
  barrier: string;
  suggestion: string;
  clarify: boolean;
  principle: string;
}> = [
  {
    regex: /\b(?:en\s+breve|pronto|a\s+la\s+mayor\s+brevedad|cuanto\s+antes|en\s+cuanto\s+pued[ae]|shortly|soon|as\s+soon\s+as\s+possible)\b/i,
    intended: 'La organización promete responder en un plazo corto tras recibir el mensaje.',
    alts: ['Puede significar unas horas, varios días laborables o incluso semanas según carga de trabajo.'],
    barrier: 'Expresión temporal vaga que genera incertidumbre sobre cuándo insistir o reclamar.',
    suggestion: '[Requiere confirmación del autor: indicar plazo concreto, p. ej. «Responderemos en un máximo de 2 días laborables»]',
    clarify: true,
    principle: 'AASPIRE Web Accessibility Guidelines · W3C COGA Clear Expectations',
  },
  {
    regex: /\b(?:ponerse\s+las\s+pilas|dar\s+en\s+el\s+clavo|ir\s+al\s+grano|a\s+bote\s+pronto|estar\s+en\s+el\s+limbo|hit\s+the\s+ground\s+running|ballpark\s+figure)\b/i,
    intended: 'Frase hecha o metáfora usada de manera informal para enfatizar rapidez o precisión.',
    alts: ['Interpretación literal confusa o desconocida fuera del grupo cultural que usa la expresión.'],
    barrier: 'Lenguaje figurado / modismo que dificulta la comprensión literal o intercultural.',
    suggestion: 'Sustituir la expresión figurada por el verbo literal exacto (p. ej. «empezar sin demora» o «estimación aproximada»).',
    clarify: false,
    principle: 'W3C COGA · ISO 24495-1 Literal Clarity',
  },
  {
    regex: /\b(?:ser[ií]a\s+conveniente|se\s+ruega|no\s+est[aá]\s+de\s+m[aá]s|quiz[aá]\s+quiera|you\s+may\s+want\s+to|we\s+encourage\s+you\s+to)\b/i,
    intended: 'Petición indirecta de una acción que el servicio espera o recomienda realizar.',
    alts: ['¿Es un requisito obligatorio que bloquea el trámite o una sugerencia opcional?'],
    barrier: 'Petición indirecta ambigua sobre si la acción es obligatoria u opcional.',
    suggestion: 'Indicar explícitamente si es obligatorio u opcional: «Es obligatorio adjuntar...» o «Es opcional pero recomendado...».',
    clarify: true,
    principle: 'AASPIRE Explicit Instructions · Direct Speech Acts',
  },
  {
    regex: /\b(?:seg[uú]n\s+criterio|bajo\s+determinadas\s+circunstancias|cuando\s+proceda|if\s+applicable|as\s+appropriate)\b/i,
    intended: 'Condición variable según el perfil o situación de la persona usuaria.',
    alts: ['No queda claro qué casos activan la regla y quién decide si aplica.'],
    barrier: 'Condición sin criterios explícitos ni ejemplos verificables.',
    suggestion: '[Requiere del autor enumerar en lista cuándo aplica exactamente la condición].',
    clarify: true,
    principle: 'W3C COGA Clear Operations & Conditions',
  },
];

export function detectNeurodiversityBarriers(text: string): PragmaticAmbiguityItem[] {
  const results: PragmaticAmbiguityItem[] = [];
  const sentences = text.split(/(?<=[.!?])\s+|\n+/).filter(Boolean);

  sentences.forEach((sent, idx) => {
    for (const pat of PRAGMATIC_PATTERNS) {
      const m = sent.match(pat.regex);
      if (m) {
        results.push({
          id: `prag-${results.length + 1}`,
          originalExpression: m[0],
          location: `Oración ${idx + 1}: «${sent.slice(0, 110)}${sent.length > 110 ? '…' : ''}»`,
          intendedMeaningInterpretation: `Interpretación probable: ${pat.intended}`,
          alternativeInterpretations: pat.alts,
          potentialBarrier: pat.barrier,
          suggestedFormulation: pat.suggestion,
          requiresAuthorClarification: pat.clarify,
          detectionMethod: 'deterministic-rule',
          principleRef: pat.principle,
        });
      }
    }
  });

  return results;
}

const INTERCULTURAL_PATTERNS: Array<{
  regex: RegExp;
  category: InterculturalFinding['category'];
  scope: string;
  explanation: string;
  neutral: string;
  contextual: string;
}> = [
  {
    regex: /\b\d{1,2}\/\d{1,2}\/\d{2,4}\b/,
    category: 'ambiguous-date',
    scope: 'España / Latinoamérica / EE. UU.',
    explanation: 'Las fechas numéricas con barras (ej. 04/05/2026) se leen como día/mes en español y como mes/día en inglés estadounidense.',
    neutral: 'Escribir el mes en letras: «4 de mayo de 2026» o formato ISO «2026-05-04».',
    contextual: 'Mantener el formato local añadiendo aclaración textual del mes.',
  },
  {
    regex: /\b(?:coger|coche|ordenador|m[oó]vil|aparcar|vale|empadronamiento|aut[oó]nomos)\b/i,
    category: 'regional-idiom',
    scope: 'Español de España vs variedades americanas',
    explanation: 'Vocablo o trámite específico de España con acepción distinta o sensible en partes de América Latina.',
    neutral: 'Usar términos ampliamente comprendidos o añadir equivalente (ej. «tomar/seleccionar», «automóvil», «computadora/ordenador», «registro municipal de domicilio»).',
    contextual: 'Conservar la voz propia añadiendo una breve glosa entre paréntesis para audiencias internacionales.',
  },
  {
    regex: /\b(?:BOE|SEPE|TGSS|AEAT|IMSERSO|IRPF|NIE|NIF|DNI)\b/,
    category: 'local-institutional-term',
    scope: 'Administración pública española',
    explanation: 'Sigla institucional o registral española no evidente para personas recién llegadas, jóvenes o usuarios transfronterizos.',
    neutral: 'Desarrollar el nombre completo en la primera mención e indicar cómo obtenerlo.',
    contextual: 'Conservar la sigla oficial añadiendo definición práctica: p. ej., «NIE (Número de Identidad de Extranjero en España)».',
  },
];

export function detectInterculturalBarriers(text: string): InterculturalFinding[] {
  const findings: InterculturalFinding[] = [];
  const sentences = text.split(/(?<=[.!?])\s+|\n+/).filter(Boolean);

  sentences.forEach((sent, idx) => {
    for (const pat of INTERCULTURAL_PATTERNS) {
      const m = sent.match(pat.regex);
      if (m) {
        findings.push({
          id: `ic-${findings.length + 1}`,
          originalExpression: m[0],
          location: `Oración ${idx + 1}`,
          category: pat.category,
          marketScope: pat.scope,
          issueExplanation: pat.explanation,
          neutralAlternative: pat.neutral,
          contextualExplanationOption: pat.contextual,
          detectionMethod: 'deterministic-rule',
        });
      }
    }
  });

  return findings;
}

export function analyseEmploymentPostingDeterministically(text: string): EmploymentInclusionSummary {
  const lower = text.toLowerCase();
  const isRecruitment = /\b(empleo|vacante|puesto|candidat|oferta de trabajo|curr[ií]culum|careers|apply now|job description|hiring)\b/i.test(text);
  const exclusionaryPatterns = [
    /\b(?:nativo digital|digital native|esp[ií]ritu joven|gente joven)\b/i,
    /\b(?:resistencia extrema al estr[eé]s|alta tolerancia a la presi[oó]n constante)\b/i,
    /\b(?:imprescindible permiso de conducir|veh[ií]culo propio)\b/i,
    /\b(?:disponibilidad total 24\/7|disponibilidad horaria absoluta)\b/i,
  ];
  const exclusionaryTermsFound: string[] = [];
  for (const r of exclusionaryPatterns) {
    const m = text.match(r);
    if (m) exclusionaryTermsFound.push(m[0]);
  }

  const accommodationMentioned = /\b(ajustes razonables|adaptaci[oó]n del proceso|reasonable accommodation|accesibilidad en el proceso)\b/i.test(lower);
  const alternativeChannelMentioned = /\b(tel[eé]fono|correo alternativo|asistencia para presentar|alternative way to apply)\b/i.test(lower);
  const mandatoryMediaRisks: string[] = [];
  if (/\b(v[ií]deo[-\s]?curr[ií]culum obligatorio|video interview mandatory|nota de voz obligatoria)\b/i.test(lower)) {
    mandatoryMediaRisks.push('Solicitud de vídeo/audio obligatorio sin canal alternativo explícito para personas sordas, con afasia o discapacidad comunicativa.');
  }
  const timeLimitWarnings: string[] = [];
  if (/\b(prueba cronometrada|test con tiempo l[ií]mite|timed test)\b/i.test(lower)) {
    timeLimitWarnings.push('Evaluación cronometrada detectada; verificar si existen adaptaciones de tiempo para dislexia o TDAH.');
  }

  const hrRecommendations: string[] = [];
  if (!accommodationMentioned) {
    hrRecommendations.push('Incluir contacto visible para solicitar ajustes razonables durante el proceso de selección.');
  }
  if (!alternativeChannelMentioned) {
    hrRecommendations.push('Ofrecer canal alternativo (correo o teléfono accesible) por si el portal de empleo bloquea lectores de pantalla.');
  }
  if (exclusionaryTermsFound.length > 0) {
    hrRecommendations.push('Revisar requisitos no esenciales o formulaciones potencialmente excluyentes por edad, movilidad o estilo neurocognitivo.');
  }

  return {
    isRecruitmentPage: isRecruitment,
    exclusionaryTermsFound,
    accommodationMentioned,
    alternativeChannelMentioned,
    timeLimitWarnings,
    mandatoryMediaRisks,
    hrRecommendations,
    nonProfilingNotice: 'Comprensia evalúa exclusivamente barreras del proceso de selección para RR. HH.; nunca puntúa, clasifica ni perfila a candidatos.',
  };
}

const BUREAUCRATIC_PATTERNS_ES: Array<{ pattern: RegExp; label: string; suggestion: string }> = [
  {
    pattern: /\bla cumplimentaci[oó]n de la presente solicitud\b/gi,
    label: '«la cumplimentación de la presente solicitud»',
    suggestion: '«presentar esta solicitud» o «rellenar este formulario»',
  },
  {
    pattern: /\bestar[aá] supeditad[ao] a\b/gi,
    label: '«estará supeditada a»',
    suggestion: '«depende de» o «requiere»',
  },
  {
    pattern: /\bacreditaci[oó]n fehaciente\b/gi,
    label: '«acreditación fehaciente»',
    suggestion: '«demostrar con un documento válido»',
  },
  {
    pattern: /\bestipulados en la normativa de aplicaci[oó]n\b/gi,
    label: '«estipulados en la normativa de aplicación»',
    suggestion: '«indicados en la norma» (especificando cuál)',
  },
  {
    pattern: /\bla formalizaci[oó]n de la solicitud se llevar[aá] a cabo\b/gi,
    label: '«la formalización de la solicitud se llevará a cabo»',
    suggestion: '«puedes presentar la solicitud»',
  },
  {
    pattern: /\bse deber[aá] aportar\b/gi,
    label: '«se deberá aportar»',
    suggestion: '«tienes que presentar» o «necesitas adjuntar»',
  },
  {
    pattern: /\bno ser[aá] preciso aportar\b/gi,
    label: '«no será preciso aportar»',
    suggestion: '«no tienes que entregar»',
  },
  {
    pattern: /\ben aras de\b/gi,
    label: '«en aras de»',
    suggestion: '«para»',
  },
  {
    pattern: /\ba los efectos de\b/gi,
    label: '«a los efectos de»',
    suggestion: '«para»',
  },
  {
    pattern: /\bcon car[aá]cter previo\b/gi,
    label: '«con carácter previo»',
    suggestion: '«antes»',
  },
  {
    pattern: /\bsituaci[oó]n de especial vulnerabilidad\b/gi,
    label: '«situación de especial vulnerabilidad»',
    suggestion: 'mantener si es término oficial y añadir quién puede recibir el apoyo',
  },
  {
    pattern: /\bitinerarios de inserci[oó]n sociolaboral\b/gi,
    label: '«itinerarios de inserción sociolaboral»',
    suggestion: '«apoyo y formación para encontrar empleo»',
  },
  {
    pattern: /\bacompañamiento sociolaboral\b/gi,
    label: '«acompañamiento sociolaboral»',
    suggestion: 'explicar en qué consiste el apoyo concreto (orientación, formación o búsqueda de empleo)',
  },
  {
    pattern: /\binclusive\b/gi,
    label: '«inclusive»',
    suggestion: '«incluido» o «ese día incluido»',
  },
];

const HIGH_STAKES_TERMS = [
  'solicitud', 'plazo', 'inclusive', 'requisito', 'normativa', 'contrato',
  'suscripción', 'cancelación', 'reembolso', 'penalización', 'obligación',
  'derecho', 'empadronamiento', 'resolución', 'admisión', 'consentimiento',
  'diagnóstico', 'tratamiento', 'deadline', 'mandatory', 'cancellation',
  'refund', 'legal', 'eligibility', 'contract', 'gdpr', 'rgpd',
];

export function extractInvariants(text: string): LanguageAnalysisResult['invariants'] {
  const numbers = Array.from(
    new Set(text.match(/\b\d+(?:[.,]\d+)?\s*(?:€|eur|%|años?|días?|meses?|horas?)?\b/gi) ?? [])
  ).slice(0, 20);

  const dates = Array.from(
    new Set(
      text.match(
        /\b(?:\d{1,2}\s+de\s+[a-záéíóú]+(?:\s+de\s+\d{4})?|\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|\d{4}-\d{2}-\d{2})\b/gi
      ) ?? []
    )
  ).slice(0, 15);

  const negations = Array.from(
    new Set(
      text.match(
        /\b(?:no\s+se|no\s+será|no\s+garantiza|no\s+tiene|no\s+incluye|no\s+está\s+incluido|únicamente|solo|salvo|excepto|sin\s+coste|never|not|unless|except|only)\b/gi
      ) ?? []
    )
  ).slice(0, 15);

  const conditions = Array.from(
    new Set(
      text.match(
        /\b(?:si\s+[a-záéíóú]+|cuando\s+[a-záéíóú]+|siempre\s+que|hasta\s+el|antes\s+de|mayores\s+de|a\s+partir\s+de|if|when|provided\s+that|until)\b/gi
      ) ?? []
    )
  ).slice(0, 15);

  return { numbers, dates, negations, conditions };
}

export function verifyInvariantPreservation(
  original: string,
  revised: string
): string[] {
  const origInv = extractInvariants(original);
  const revLower = revised.toLowerCase();
  const warnings: string[] = [];

  for (const d of origInv.dates) {
    if (!revLower.includes(d.toLowerCase())) {
      warnings.push(`Check preserved date: "${d}" was modified or omitted in draft.`);
    }
  }

  for (const n of origInv.numbers) {
    const numCore = n.match(/\d+(?:[.,]\d+)?/)?.[0];
    if (numCore && !revLower.includes(numCore)) {
      warnings.push(`Check preserved figure/number: "${n}" may have changed.`);
    }
  }

  if (/\bmayores de\b/i.test(original) && /\ba partir de\b/i.test(revised)) {
    warnings.push('Semantic shift risk: "mayores de" (> threshold) must not become "a partir de" (>= threshold).');
  }

  if (/\binclusive\b/i.test(original) && !/\b(?:incluido|incluida|inclusive|included)\b/i.test(revised)) {
    warnings.push('Deadline risk: verify that the inclusive end date is still explicitly stated as included.');
  }

  if (/\bno garantiza\b/i.test(original) && !/\bno garantiza\b|\bno asegura\b|\bno implica\b/i.test(revised)) {
    warnings.push('Expectation risk: preserve the disclaimer that applying does not guarantee admission.');
  }

  return warnings;
}

export function analyseLanguageDeterministically(
  rawText: string,
  languageHint?: string
): LanguageAnalysisResult {
  const text = rawText.trim();
  const detectedLanguage =
    languageHint && languageHint !== 'auto' ? languageHint : detectTextLanguage(text);

  const paragraphs = text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  const sentences = text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  const words = text
    .replace(/[.,;:!?()"'«»[\]{}]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  const wordCount = words.length;
  const sentenceCount = Math.max(sentences.length, wordCount > 0 ? 1 : 0);
  const avgWordsPerSentence =
    sentenceCount > 0 ? Number((wordCount / sentenceCount).toFixed(1)) : 0;

  const longSentencesCount = sentences.filter(
    (s) => s.split(/\s+/).filter(Boolean).length > 25
  ).length;

  const acronyms = Array.from(
    new Set(text.match(/\b[A-ZÁÉÍÓÚÑ]{2,6}\b/g) ?? [])
  ).filter((a) => !['EUR', 'IVA', 'DNI', 'NIF', 'UE', 'BOE', 'URL', 'PDF', 'W3C'].includes(a));

  const complexTerms = Array.from(
    new Set(
      words
        .filter((w) => w.length >= 13 && !w.startsWith('http'))
        .map((w) => w.toLowerCase())
    )
  ).slice(0, 12);

  const nominalizationsCount = (
    text.match(/\b\w+(?:ción|sión|miento|dad|tud|encia|ancia)\b/gi) ?? []
  ).length;

  const doubleNegativesCount = (
    text.match(/\b(?:no\s+(?:es\s+)?(?:in|im|des)[a-záéíóú]+|sin\s+ning[uú]n|no\s+carece)\b/gi) ?? []
  ).length;

  const spanishReadability =
    detectedLanguage === 'es'
      ? computeSpanishReadability(words, sentenceCount)
      : { fernandezHuertaScore: null, infleszLevel: null };

  const bureaucraticPhrases: string[] = [];
  for (const item of BUREAUCRATIC_PATTERNS_ES) {
    if (item.pattern.test(text)) {
      bureaucraticPhrases.push(`${item.label} -> ${item.suggestion}`);
    }
  }

  const passiveMatches = text.match(
    /\b(?:se\s+(?:deberá|llevará|podrán|establece|realizará|tramitará)|es\s+necesario|será\s+preciso|is\s+required|must\s+be\s+submitted)\b/gi
  );
  const passiveHeuristics = Array.from(new Set(passiveMatches ?? [])).slice(0, 8);

  const lower = text.toLowerCase();
  const highStakesSignals = HIGH_STAKES_TERMS.filter((t) => lower.includes(t));
  const highStakesDetected = highStakesSignals.length > 0;
  const invariants = extractInvariants(text);
  const neurodiversityFindings = detectNeurodiversityBarriers(text);
  const interculturalFindings = detectInterculturalBarriers(text);

  const limitations: string[] = [
    'Word and sentence counts are descriptive structural proxies, not direct measurements of human comprehension.',
  ];
  if (wordCount < 40) {
    limitations.push(
      'Sample < 40 words: Fernández-Huerta / INFLESZ scores are intentionally omitted as statistically unreliable.'
    );
  }
  if (!['es', 'en'].includes(detectedLanguage)) {
    limitations.push(
      `No language-specific readability formula is validated here for "${detectedLanguage}"; structural counts require native human verification.`
    );
  }

  return {
    detectedLanguage,
    wordCount,
    sentenceCount,
    paragraphCount: paragraphs.length,
    avgWordsPerSentence,
    longSentencesCount,
    complexTerms,
    unexplainedAcronyms: acronyms.slice(0, 10),
    bureaucraticPhrases,
    passiveHeuristics,
    nominalizationsCount,
    doubleNegativesCount,
    fernandezHuertaScore: spanishReadability.fernandezHuertaScore,
    infleszLevel: spanishReadability.infleszLevel,
    highStakesDetected,
    highStakesSignals: highStakesSignals.slice(0, 8),
    neurodiversityFindings,
    interculturalFindings,
    invariants,
    limitations,
  };
}

export function deterministicClearRewrite(
  text: string,
  mode: RewriteMode,
  sourceLanguage: string,
  targetLanguage: string,
  latencyMs = 4
): LanguageRewrite {
  let revised = text.trim();
  const changes: LanguageRewriteChange[] = [];

  const replacements: Array<{
    regex: RegExp;
    replacement: string;
    reason: string;
    category: string;
    risk: 'low' | 'medium' | 'high';
  }> = [
    {
      regex: /La cumplimentación de la presente solicitud estará supeditada a la acreditación fehaciente de los requisitos estipulados en la normativa de aplicación\.?/gi,
      replacement:
        'Para presentar esta solicitud, debes demostrar que cumples los requisitos establecidos en la normativa.',
      reason: 'Sustituye perífrasis nominal y tecnicismo administrativo por acción directa en segunda persona.',
      category: 'bureaucratic-phrasing',
      risk: 'medium',
    },
    {
      regex: /La formalización de la solicitud se llevará a cabo mediante el formulario disponible en esta página hasta el 20 de enero, inclusive\./gi,
      replacement:
        'Puedes presentar la solicitud con el formulario de esta página hasta el 20 de enero (ese día incluido).',
      reason: 'Elimina nominalización («formalización») y aclara que el último día está incluido.',
      category: 'clear-action-deadline',
      risk: 'medium',
    },
    {
      regex: /Se deberá aportar un documento de identidad y un justificante de empadronamiento\./gi,
      replacement:
        'Necesitas presentar dos documentos: un documento de identidad y un justificante de empadronamiento.',
      reason: 'Hace explícita la lista de documentos necesarios en voz activa.',
      category: 'direct-instruction',
      risk: 'low',
    },
    {
      regex: /La participación no tiene coste\.\s*La presentación de la solicitud no garantiza la admisión\./gi,
      replacement:
        'Participar es gratis. Enviar la solicitud no garantiza que te admitan.',
      reason: 'Simplifica el vocabulario manteniendo intacta la advertencia sobre admisión.',
      category: 'expectations-preservation',
      risk: 'medium',
    },
    {
      regex: /\bno será preciso aportar el documento si la entidad ya dispone de él\b/gi,
      replacement: 'si la entidad ya tiene el documento, no tienes que entregarlo otra vez',
      reason: 'Estructura condicional directa manteniendo la condición original.',
      category: 'conditional-clarity',
      risk: 'low',
    },
    {
      regex: /\binclusive\b/gi,
      replacement: 'incluido',
      reason: 'Aclara un término jurídico frecuente en plazos.',
      category: 'terminology',
      risk: 'low',
    },
    {
      regex: /\ben aras de\b/gi,
      replacement: 'para',
      reason: 'Sustituye locución arcaica por preposición común.',
      category: 'plain-vocabulary',
      risk: 'low',
    },
    {
      regex: /\bcon carácter previo\b/gi,
      replacement: 'antes',
      reason: 'Expresión temporal directa.',
      category: 'plain-vocabulary',
      risk: 'low',
    },
    {
      regex: /\ben breve\b/gi,
      replacement: 'en el plazo indicado por la organización [confirmar días exactos]',
      reason: 'Evita vaguedad temporal sin inventar un plazo no confirmado.',
      category: 'neurodiversity-timing',
      risk: 'medium',
    },
  ];

  for (const rule of replacements) {
    const match = revised.match(rule.regex);
    if (match) {
      revised = revised.replace(rule.regex, rule.replacement);
      changes.push({
        original: match[0],
        replacement: rule.replacement,
        reason: rule.reason,
        category: rule.category,
        confidence: 'high',
        semanticRisk: rule.risk,
      });
    }
  }

  if ((mode === 'easy-read-draft' || mode === 'easy-language') && changes.length === 0) {
    revised = revised
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter(Boolean)
      .join('\n\n');
  }

  const invariantWarnings = verifyInvariantPreservation(text, revised);
  const analysis = analyseLanguageDeterministically(text, sourceLanguage);

  const isEs = sourceLanguage.startsWith('es') || targetLanguage.startsWith('es');
  const terminologyWarnings: string[] = [];
  if (analysis.unexplainedAcronyms.length > 0) {
    terminologyWarnings.push(
      isEs
        ? `Siglas sin desarrollar detectadas: ${analysis.unexplainedAcronyms.join(', ')}. Conviene explicarlas en la primera mención.`
        : `Unexplained acronyms detected: ${analysis.unexplainedAcronyms.join(', ')}. Spell out on first mention.`
    );
  }
  if ((analysis.neurodiversityFindings?.length ?? 0) > 0) {
    terminologyWarnings.push(
      isEs
        ? `${analysis.neurodiversityFindings?.length} expresión(es) pragmática(s) o temporales vagas marcadas para revisión literal.`
        : `${analysis.neurodiversityFindings?.length} pragmatic/vague timing expression(s) flagged for literal clarity.`
    );
  }
  if (mode === 'easy-read-draft') {
    terminologyWarnings.push(
      isEs
        ? 'Borrador — requiere validación con personas destinatarias y proceso cualificado (UNE 153101:2018 EX).'
        : 'Draft — requires validation by the intended users / qualified validation process (UNE 153101:2018 EX).'
    );
  }

  const meaningWarnings = [...invariantWarnings];
  if (analysis.highStakesDetected) {
    meaningWarnings.push(
      isEs
        ? `Contenido de alto impacto jurídico/administrativo (${analysis.highStakesSignals.slice(0, 4).join(', ')}). Verificar literalmente obligaciones, importes y plazos antes de publicar.`
        : `High-stakes content detected (${analysis.highStakesSignals.slice(0, 4).join(', ')}). Verify all obligations and dates before publication.`
    );
  }

  return {
    sourceLanguage,
    targetLanguage,
    mode,
    originalText: text,
    revisedText: revised,
    changes,
    terminologyWarnings,
    meaningPreservationWarnings: meaningWarnings,
    humanReviewRequired: true,
    limitations: [
      isEs
        ? 'Pasada determinista basada en reglas ejecutada localmente sin IA generativa.'
        : 'Deterministic rule-based pass executed locally without generative AI.',
      ...(changes.length === 0
        ? [
            isEs
              ? 'No coincidió ninguna regla automática predefinida; activa asistencia IA en servidor o revisa manualmente.'
              : 'No built-in boilerplate rule matched this exact text; enable server Gemini assistance or apply manual editorial review.',
          ]
        : []),
    ],
    aiMetadata: {
      usedAi: false,
      fallbackReason: isEs ? 'Modo determinista sin conexión' : 'Deterministic offline mode',
      latencyMs,
    },
  };
}
