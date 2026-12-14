import React, { useRef, useState } from 'react';
import { AlertTriangle, Check, Copy, FileEdit, FileUp, Loader2 } from 'lucide-react';
import type {
  EmploymentInclusionSummary,
  LanguageAnalysisResult,
  LanguageRewrite,
  RewriteMode,
} from '../../shared/types';
import { analyseLanguageDeterministically } from '../../shared/languageMetrics';
import { SUPPORTED_LOCALES } from '../i18n/locales';
import { copyToClipboardSafe, safeParseJson } from '../utils/http';

const SAMPLE_ADMIN_ES =
  'La cumplimentación de la presente solicitud estará supeditada a la acreditación fehaciente de los requisitos estipulados en la normativa de aplicación. En su caso, deberá remitirlo en cuanto pueda antes del 04/05/2026 al órgano competente según BOE.';

const SAMPLE_CP_DEMO =
  'El programa de acompañamiento sociolaboral está dirigido a personas mayores de 18 años empadronadas en el municipio que se encuentren en situación de desempleo. La formalización de la solicitud se llevará a cabo mediante el formulario disponible en esta página hasta el 20 de enero, inclusive. Se deberá aportar un documento de identidad y un justificante de empadronamiento. La participación no tiene coste. La presentación de la solicitud no garantiza la admisión.';

const SAMPLE_JOB_AD =
  'Buscamos perfil nativo digital joven y con disponibilidad horaria total para trabajar bajo presión en entorno dinámico. Se requiere carnet de conducir B y envío de videocurrículum obligatorio de 2 minutos.';

const REWRITE_MODE_OPTIONS: Array<{ value: RewriteMode; label: string }> = [
  { value: 'plain', label: 'Lenguaje llano (ref. ISO 24495-1)' },
  { value: 'clear', label: 'Lenguaje claro' },
  { value: 'correction', label: 'Corrección profesional' },
  { value: 'easy-language', label: 'Adaptación sencilla' },
  { value: 'easy-read-draft', label: 'Borrador Lectura Fácil (pendiente validación)' },
  { value: 'literal-unambiguous', label: 'Literal / sin ambigüedad pragmática' },
  { value: 'intercultural', label: 'Neutral intercultural (sin modismos locales)' },
  { value: 'administrative', label: 'Administrativo comprensible' },
  { value: 'consumer', label: 'Consumo y condiciones claras' },
  { value: 'educational', label: 'Didáctico / formativo' },
  { value: 'professional', label: 'Profesional B2B' },
  { value: 'specialist-explained', label: 'Técnico con glosario explicado' },
];

export function LanguagePage() {
  const [text, setText] = useState(SAMPLE_CP_DEMO);
  const [mode, setMode] = useState<RewriteMode>('plain');
  const [targetLang, setTargetLang] = useState('es');
  const [targetMarket, setTargetMarket] = useState('ES');
  const [includeEmployment, setIncludeEmployment] = useState(false);

  const [analysis, setAnalysis] = useState<LanguageAnalysisResult>(() =>
    analyseLanguageDeterministically(SAMPLE_CP_DEMO, 'auto')
  );
  const [employmentSummary, setEmploymentSummary] = useState<EmploymentInclusionSummary | null>(null);
  const [rewrite, setRewrite] = useState<LanguageRewrite | null>(null);
  const [editableDraft, setEditableDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadMeta, setUploadMeta] = useState<{
    fileName: string;
    fileType: string;
    pageCount: number;
    extractedChars: number;
    likelyScannedPdf: boolean;
    warnings: string[];
  } | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [acceptedChanges, setAcceptedChanges] = useState<Record<number, boolean>>({});
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const runDeterministicLocal = (value: string) => {
    setAnalysis(analyseLanguageDeterministically(value, 'auto'));
  };

  const handleDocumentUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    setUploadMeta(null);

    if (file.size > 5 * 1024 * 1024) {
      setUploadError('El archivo supera el límite de 5 MB. Divide el documento o pega un fragmento concreto.');
      e.target.value = '';
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('includeEmployment', String(includeEmployment));

      const res = await fetch('/api/v1/language/upload', {
        method: 'POST',
        body: formData,
      });
      const data = await safeParseJson<{
        userMessage?: string;
        document?: {
          fileName: string;
          fileType: string;
          pageCount: number;
          extractedChars: number;
          likelyScannedPdf?: boolean;
          warnings?: string[];
          text?: string;
        };
        analysis?: LanguageAnalysisResult | null;
        employmentSummary?: EmploymentInclusionSummary | null;
      }>(res);
      if (!res.ok || !data?.document) {
        setUploadError(data?.userMessage || 'No se pudo leer este documento.');
        return;
      }

      const doc = data.document;
      setUploadMeta({
        fileName: doc.fileName,
        fileType: doc.fileType,
        pageCount: doc.pageCount,
        extractedChars: doc.extractedChars,
        likelyScannedPdf: Boolean(doc.likelyScannedPdf),
        warnings: Array.isArray(doc.warnings) ? doc.warnings : [],
      });
      setRewrite(null);

      if (doc.text) {
        setText(doc.text);
        if (data.analysis) {
          setAnalysis(data.analysis);
        } else {
          runDeterministicLocal(doc.text);
        }
        setEmploymentSummary(data.employmentSummary || null);
      }
    } catch {
      setUploadError('No se pudo conectar con el extractor de documentos en este momento.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const runServerAnalysis = async (value: string, withEmployment: boolean) => {
    try {
      const res = await fetch('/api/v1/language/analyse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: value,
          language: 'auto',
          includeEmployment: withEmployment,
        }),
      });
      if (res.ok) {
        const data = await safeParseJson<LanguageAnalysisResult & { employmentSummary?: EmploymentInclusionSummary }>(res);
        if (data) {
          setAnalysis(data);
          setEmploymentSummary(data.employmentSummary || null);
        }
      }
    } catch {
      runDeterministicLocal(value);
    }
  };

  const handleRewrite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    setLoading(true);
    setUploadError(null);
    await runServerAnalysis(text, includeEmployment);
    try {
      const res = await fetch('/api/v1/language/rewrite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text,
          mode,
          sourceLanguage: analysis.detectedLanguage || 'auto',
          targetLanguage: targetLang,
          targetMarket,
          allowAi: true,
        }),
      });
      const data = await safeParseJson<LanguageRewrite & { userMessage?: string }>(res);
      if (!res.ok || !data?.revisedText) {
        setUploadError(data?.userMessage || 'No se pudo generar la propuesta editorial en este momento.');
        return;
      }
      setRewrite(data);
      setEditableDraft(data.revisedText);
      const initialAccepted: Record<number, boolean> = {};
      data.changes.forEach((_, idx) => {
        initialAccepted[idx] = true;
      });
      setAcceptedChanges(initialAccepted);
    } catch {
      setUploadError('Error de red al solicitar la adaptación del texto.');
    } finally {
      setLoading(false);
    }
  };

  const handleRebuildFromSelections = () => {
    if (!rewrite) return;
    let built = text;
    let appliedAny = false;
    rewrite.changes.forEach((c, idx) => {
      if (acceptedChanges[idx] && c.original && built.includes(c.original)) {
        built = built.replace(c.original, c.replacement);
        appliedAny = true;
      }
    });
    setEditableDraft(appliedAny ? built : rewrite.revisedText);
  };

  const handleCopy = async () => {
    const out = editableDraft || rewrite?.revisedText;
    if (!out) return;
    if (await copyToClipboardSafe(out)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <header className="space-y-3 max-w-3xl">
        <p className="text-xs font-semibold text-[var(--interactive)]">
          Comprensia Language · ISO 24495-1, legibilidad española y cribado pragmático e intercultural
        </p>
        <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">
          Análisis lingüístico, neurodiversidad e invariantes
        </h1>
        <p className="text-base text-[var(--text-secondary)]">
          Calcula legibilidad determinista (Fernández-Huerta e INFLESZ desde 40 palabras), identifica ambigüedad pragmática e idiomática y protege cifras, fechas y negaciones. Las propuestas editoriales son borradores para revisión humana obligatoria.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Input + Deterministic Metrics */}
        <section className="lg:col-span-6 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
              Texto o documento de entrada
            </h2>
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <input
                ref={fileInputRef}
                id="language-file-upload"
                type="file"
                accept=".pdf,.txt,.md,.html,.htm,application/pdf,text/plain,text/markdown,text/html"
                onChange={handleDocumentUpload}
                className="sr-only"
              />
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] font-semibold text-[var(--text-primary)] hover:border-[var(--interactive)] cursor-pointer disabled:opacity-50"
              >
                {uploading ? (
                  <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                ) : (
                  <FileUp size={14} aria-hidden="true" />
                )}
                {uploading ? 'Extrayendo...' : 'Subir .pdf / .txt'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setUploadMeta(null);
                  setUploadError(null);
                  setText(SAMPLE_ADMIN_ES);
                  runDeterministicLocal(SAMPLE_ADMIN_ES);
                  setRewrite(null);
                }}
                className="underline text-[var(--interactive)] cursor-pointer"
              >
                Texto administrativo
              </button>
              <button
                type="button"
                onClick={() => {
                  setUploadMeta(null);
                  setUploadError(null);
                  setText(SAMPLE_CP_DEMO);
                  runDeterministicLocal(SAMPLE_CP_DEMO);
                  setRewrite(null);
                }}
                className="underline text-[var(--interactive)] cursor-pointer"
              >
                Caso CP-DEMO-001
              </button>
              <button
                type="button"
                onClick={() => {
                  setUploadMeta(null);
                  setUploadError(null);
                  setText(SAMPLE_JOB_AD);
                  setIncludeEmployment(true);
                  runServerAnalysis(SAMPLE_JOB_AD, true);
                  setRewrite(null);
                }}
                className="underline text-[var(--interactive)] cursor-pointer"
              >
                Oferta de empleo
              </button>
            </div>
          </div>

          {uploadError && (
            <div role="alert" className="rounded-lg border border-[var(--danger)] p-3 text-xs text-[var(--danger)] font-medium">
              {uploadError}
            </div>
          )}

          {uploadMeta && (
            <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 text-xs space-y-1">
              <p className="font-semibold text-[var(--text-primary)]">
                Documento extraído: {uploadMeta.fileName} ({uploadMeta.fileType.toUpperCase()}) · {uploadMeta.pageCount} pág. · {uploadMeta.extractedChars.toLocaleString('es-ES')} caracteres
              </p>
              {uploadMeta.warnings.map((w, idx) => (
                <p key={idx} className="text-[var(--warning)]">
                  {w}
                </p>
              ))}
            </div>
          )}

          <form onSubmit={handleRewrite} className="space-y-4">
            <div>
              <label htmlFor="language-source-text" className="sr-only">
                Texto a analizar o adaptar
              </label>
              <textarea
                id="language-source-text"
                rows={7}
                value={text}
                onChange={(e) => {
                  setText(e.target.value);
                  runDeterministicLocal(e.target.value);
                }}
                className="w-full p-3.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)] text-sm leading-relaxed"
                placeholder="Pega aquí un párrafo administrativo, aviso legal, instrucciones o sube un documento PDF o TXT..."
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="rewrite-mode" className="block text-xs font-semibold mb-1 text-[var(--text-secondary)]">
                  Modo editorial
                </label>
                <select
                  id="rewrite-mode"
                  value={mode}
                  onChange={(e) => setMode(e.target.value as RewriteMode)}
                  className="w-full min-h-10 px-2.5 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-xs"
                >
                  {REWRITE_MODE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="target-lang" className="block text-xs font-semibold mb-1 text-[var(--text-secondary)]">
                  Idioma de salida (27 idiomas)
                </label>
                <select
                  id="target-lang"
                  value={targetLang}
                  onChange={(e) => setTargetLang(e.target.value)}
                  className="w-full min-h-10 px-2.5 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-xs"
                >
                  {SUPPORTED_LOCALES.map((loc) => (
                    <option key={loc.code} value={loc.code}>
                      {loc.nativeName} ({loc.code})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="target-market" className="block text-xs font-semibold mb-1 text-[var(--text-secondary)]">
                  Ámbito / mercado
                </label>
                <select
                  id="target-market"
                  value={targetMarket}
                  onChange={(e) => setTargetMarket(e.target.value)}
                  className="w-full min-h-10 px-2.5 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-xs"
                >
                  <option value="ES">España (ES)</option>
                  <option value="LATAM-general">América Latina neutra</option>
                  <option value="EU">Unión Europea</option>
                  <option value="International">Internacional</option>
                </select>
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-[var(--text-primary)] cursor-pointer">
              <input
                type="checkbox"
                checked={includeEmployment}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setIncludeEmployment(checked);
                  if (checked) {
                    runServerAnalysis(text, true);
                  } else {
                    setEmploymentSummary(null);
                  }
                }}
              />
              <span>Incluir comprobación de barreras en oferta o puesto de empleo (sin perfilado)</span>
            </label>

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={loading || !text.trim()}
                className="inline-flex items-center gap-2 min-h-11 px-5 py-2.5 rounded-lg bg-[var(--interactive)] text-white text-sm font-semibold hover:bg-[var(--interactive-hover)] disabled:opacity-50 cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 size={18} className="animate-spin" aria-hidden="true" />
                    Analizando y redactando...
                  </>
                ) : (
                  <>
                    <FileEdit size={18} aria-hidden="true" />
                    Analizar y proponer borrador
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Deterministic Telemetry */}
          <div className="border-t border-[var(--border)] pt-5 space-y-4">
            <h3 className="text-sm font-bold text-[var(--text-primary)]">
              Métricas deterministas ({analysis.detectedLanguage})
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 tabular-nums text-center">
              <div className="p-2.5 rounded-lg bg-[var(--surface)] border border-[var(--border)]">
                <p className="text-[11px] text-[var(--text-muted)]">Palabras</p>
                <p className="font-mono text-base font-bold">{analysis.wordCount}</p>
              </div>
              <div className="p-2.5 rounded-lg bg-[var(--surface)] border border-[var(--border)]">
                <p className="text-[11px] text-[var(--text-muted)]">Frases</p>
                <p className="font-mono text-base font-bold">{analysis.sentenceCount}</p>
              </div>
              <div className="p-2.5 rounded-lg bg-[var(--surface)] border border-[var(--border)]">
                <p className="text-[11px] text-[var(--text-muted)]">Pal./frase</p>
                <p className="font-mono text-base font-bold">{analysis.avgWordsPerSentence}</p>
              </div>
              <div className="p-2.5 rounded-lg bg-[var(--surface)] border border-[var(--border)]">
                <p className="text-[11px] text-[var(--text-muted)]">Frases &gt;25</p>
                <p className="font-mono text-base font-bold">{analysis.longSentencesCount}</p>
              </div>
              <div className="p-2.5 rounded-lg bg-[var(--surface)] border border-[var(--border)]">
                <p className="text-[11px] text-[var(--text-muted)]">INFLESZ</p>
                <p className="font-mono text-xs font-bold pt-1">
                  {analysis.fernandezHuertaScore !== null &&
                  analysis.fernandezHuertaScore !== undefined
                    ? `${analysis.fernandezHuertaScore} (${analysis.infleszLevel})`
                    : '< 40 pal.'}
                </p>
              </div>
            </div>

            {analysis.bureaucraticPhrases.length > 0 && (
              <div className="text-xs space-y-1">
                <p className="font-semibold text-[var(--text-primary)]">
                  Expresiones administrativas detectadas ({analysis.bureaucraticPhrases.length}):
                </p>
                <p className="text-[var(--text-secondary)]">
                  {analysis.bureaucraticPhrases.join(' · ')}
                </p>
              </div>
            )}

            {analysis.highStakesDetected && (
              <div className="rounded-lg border border-[var(--warning)] p-3 text-xs space-y-1">
                <p className="font-semibold text-[var(--warning)] flex items-center gap-1.5">
                  <AlertTriangle size={15} aria-hidden="true" />
                  Contenido de alto impacto jurídico/administrativo detectado
                </p>
                <p className="text-[var(--text-secondary)]">
                  Invariantes a conservar literalmente:{' '}
                  {[...analysis.invariants.dates, ...analysis.invariants.numbers, ...analysis.invariants.negations].join(', ') || 'requisitos y condiciones'}.
                </p>
              </div>
            )}

            {/* Neurodiversity Pragmatic Findings */}
            {analysis.neurodiversityFindings && analysis.neurodiversityFindings.length > 0 && (
              <div className="space-y-2 border-t border-[var(--border)] pt-3">
                <p className="text-xs font-bold text-[var(--text-primary)]">
                  Cribado pragmático / neurodiversidad ({analysis.neurodiversityFindings.length})
                </p>
                {analysis.neurodiversityFindings.map((nf) => (
                  <div
                    key={nf.id}
                    className="p-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-xs space-y-1"
                  >
                    <p className="font-semibold text-[var(--text-primary)]">
                      Expresión: «{nf.originalExpression}» ({nf.principleRef})
                    </p>
                    <p className="text-[var(--text-secondary)]">{nf.potentialBarrier}</p>
                    <p className="text-[var(--text-primary)]">
                      Alternativa sugerida: {nf.suggestedFormulation}
                    </p>
                    {nf.requiresAuthorClarification && (
                      <p className="text-[var(--warning)] font-semibold">
                        El autor debe precisar dato concreto (no inventar plazos ni condiciones).
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Intercultural Findings */}
            {analysis.interculturalFindings && analysis.interculturalFindings.length > 0 && (
              <div className="space-y-2 border-t border-[var(--border)] pt-3">
                <p className="text-xs font-bold text-[var(--text-primary)]">
                  Hallazgos de claridad intercultural ({analysis.interculturalFindings.length})
                </p>
                {analysis.interculturalFindings.map((ic) => (
                  <div
                    key={ic.id}
                    className="p-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-xs space-y-1"
                  >
                    <p className="font-semibold text-[var(--text-primary)]">
                      «{ic.originalExpression}» · Ámbito: {ic.marketScope}
                    </p>
                    <p className="text-[var(--text-secondary)]">{ic.issueExplanation}</p>
                    <p className="text-[var(--text-primary)]">
                      Opción neutra: {ic.neutralAlternative}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* Employment Inclusion Screening */}
            {employmentSummary && (
              <div className="space-y-2 border-t border-[var(--border)] pt-3 text-xs">
                <p className="font-bold text-[var(--text-primary)]">
                  Revisión de barreras en oferta de empleo
                </p>
                <p className="text-[var(--warning)]">{employmentSummary.nonProfilingNotice}</p>
                <ul className="list-disc pl-5 text-[var(--text-secondary)] space-y-1">
                  {employmentSummary.hrRecommendations.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>

        {/* Right: Editable Before / After Draft */}
        <section className="lg:col-span-6 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
              Borrador editorial editable (para revisión humana)
            </h2>
            {rewrite && (
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border)] text-xs font-semibold cursor-pointer"
              >
                {copied ? <Check size={14} /> : <Copy size={14} />}
                {copied ? 'Copiado' : 'Copiar borrador'}
              </button>
            )}
          </div>

          {!rewrite ? (
            <p className="text-sm text-[var(--text-secondary)]">
              Pulsa «Analizar y proponer borrador» para obtener una adaptación explicada sin sobrescribir el texto original. Si la clave de Gemini no está configurada, se ejecutan reglas deterministas locales.
            </p>
          ) : (
            <div className="space-y-5">
              {rewrite.mode === 'easy-read-draft' && (
                <div className="rounded-lg border border-[var(--warning)] p-3 text-xs font-semibold text-[var(--warning)]">
                  Borrador — requiere validación por personas destinatarias / proceso cualificado (UNE 153101:2018 EX). Nunca presentar como Lectura Fácil validada.
                </div>
              )}

              <div>
                <label htmlFor="editable-draft-output" className="block text-xs font-semibold mb-1.5 text-[var(--text-secondary)]">
                  Versión propuesta (puedes editarla directamente antes de copiar)
                </label>
                <textarea
                  id="editable-draft-output"
                  rows={6}
                  value={editableDraft}
                  onChange={(e) => setEditableDraft(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4 text-sm leading-relaxed text-[var(--text-primary)]"
                />
              </div>

              <div className="text-xs text-[var(--text-muted)] flex flex-wrap gap-2">
                <span>
                  Motor: {rewrite.aiMetadata.usedAi ? `Asistencia IA (${rewrite.aiMetadata.model})` : 'Reglas deterministas locales'}
                </span>
                <span aria-hidden="true">·</span>
                <span>Mercado: {rewrite.targetMarket || targetMarket}</span>
                <span aria-hidden="true">·</span>
                <span>Latencia: {rewrite.aiMetadata.latencyMs} ms</span>
                <span aria-hidden="true">·</span>
                <span>Revisión humana obligatoria</span>
              </div>

              {rewrite.meaningPreservationWarnings.length > 0 && (
                <div className="space-y-1 text-xs text-[var(--warning)]">
                  <p className="font-semibold">Alertas de preservación semántica:</p>
                  <ul className="list-disc pl-5 space-y-1">
                    {rewrite.meaningPreservationWarnings.map((w, i) => (
                      <li key={i}>{w}</li>
                    ))}
                  </ul>
                </div>
              )}

              {rewrite.changes.length > 0 && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-[var(--text-primary)]">
                      Cambios explicados ({rewrite.changes.length})
                    </p>
                    <button
                      type="button"
                      onClick={handleRebuildFromSelections}
                      className="text-xs font-semibold underline text-[var(--interactive)] cursor-pointer"
                    >
                      Aplicar cambios marcados al borrador
                    </button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left border-collapse">
                      <thead>
                        <tr className="border-b border-[var(--border)] text-[var(--text-muted)]">
                          <th className="py-2 pr-2">Usar</th>
                          <th className="py-2 px-2">Original → Propuesta</th>
                          <th className="py-2 pl-2">Motivo y riesgo</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rewrite.changes.map((c, idx) => (
                          <tr key={idx} className="border-b border-[var(--border)] last:border-b-0 align-top">
                            <td className="py-2.5 pr-2">
                              <input
                                type="checkbox"
                                aria-label={`Aceptar cambio ${idx + 1}`}
                                checked={acceptedChanges[idx] ?? true}
                                onChange={(e) =>
                                  setAcceptedChanges((prev) => ({
                                    ...prev,
                                    [idx]: e.target.checked,
                                  }))
                                }
                              />
                            </td>
                            <td className="py-2.5 px-2 space-y-1">
                              <p className="line-through text-[var(--text-muted)]">{c.original}</p>
                              <p className="font-semibold text-[var(--text-primary)]">{c.replacement}</p>
                            </td>
                            <td className="py-2.5 pl-2 text-[var(--text-secondary)]">
                              <p>{c.reason}</p>
                              <p className="font-mono text-[11px] text-[var(--text-muted)] mt-0.5">
                                {c.category} · riesgo {c.semanticRisk}
                              </p>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
