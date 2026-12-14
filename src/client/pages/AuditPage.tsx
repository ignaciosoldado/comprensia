import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  CloudUpload,
  Code2,
  Copy,
  Download,
  FileUp,
  Loader2,
  Printer,
  Search,
  ShieldAlert,
} from 'lucide-react';
import type {
  ApiError,
  Audit,
  AuditFinding,
  Project,
  ResponsibleRole,
} from '../../shared/types';
import type { AppRoute } from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import { listCloudProjects, saveAuditToCloudProject } from '../services/cloudStore';
import { copyToClipboardSafe, normalizeAuditUrlInput, safeParseJson } from '../utils/http';

interface AuditPageProps {
  initialUrl?: string;
  navigate?: (to: AppRoute, query?: string) => void;
}

type AuditInputMode = 'rendered' | 'static' | 'multi-page' | 'uploaded-html';
type JourneyOption =
  | 'general'
  | 'contact'
  | 'appointment'
  | 'purchase-checkout'
  | 'cancellation'
  | 'job-application'
  | 'consent-privacy';

interface SavedAuditSummary {
  id: string;
  targetUrl: string;
  pageTitle: string;
  mode: string;
  completedAt: string;
  findingsCount: number;
}

const ROLE_OPTIONS: Array<{ value: ResponsibleRole; label: string }> = [
  { value: 'developer', label: 'Desarrollo' },
  { value: 'designer', label: 'Diseño / UX' },
  { value: 'copywriter', label: 'Redacción / Contenidos' },
  { value: 'translator', label: 'Traducción / L10n' },
  { value: 'legal', label: 'Legal / Cumplimiento' },
  { value: 'hr', label: 'RR. HH. / Talento' },
  { value: 'customer-service', label: 'Atención al usuario' },
  { value: 'accessibility', label: 'Accesibilidad' },
  { value: 'management', label: 'Dirección / Producto' },
];

const STATUS_OPTIONS: Array<{ value: AuditFinding['status']; label: string }> = [
  { value: 'open', label: 'Abierto' },
  { value: 'needs-review', label: 'Requiere revisión' },
  { value: 'accepted', label: 'Aceptado' },
  { value: 'fixed', label: 'Corregido' },
  { value: 'dismissed', label: 'Descartado' },
];

const SAMPLE_HTML = `<!doctype html>
<html lang="es">
<head><title>Trámite de ejemplo con barreras</title></head>
<body style="background:#ffffff;color:#8a8a8a;font-family:sans-serif;padding:24px;">
  <h1>Solicitud de asistencia</h1>
  <p>La cumplimentación de la presente solicitud estará supeditada a la acreditación fehaciente de los requisitos estipulados en la normativa.</p>
  <form>
    <input type="text" placeholder="NIF o documento" />
    <button type="submit" style="width:16px;height:16px;font-size:10px;">OK</button>
  </form>
</body>
</html>`;

export function AuditPage({ initialUrl = '', navigate }: AuditPageProps) {
  const { user, authReady } = useAuth();
  const [urlInput, setUrlInput] = useState(initialUrl);
  const [auditMode, setAuditMode] = useState<AuditInputMode>('rendered');
  const [maxPages, setMaxPages] = useState<number>(3);
  const [journeyType, setJourneyType] = useState<JourneyOption>('general');
  const [includeEmployment, setIncludeEmployment] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [uploadTitle, setUploadTitle] = useState('documento-local.html');
  const [uploadHtml, setUploadHtml] = useState(SAMPLE_HTML);

  const [projects, setProjects] = useState<Project[]>([]);
  const [cloudProjects, setCloudProjects] = useState<Project[]>([]);
  const [cloudProjectTarget, setCloudProjectTarget] = useState<string>('');
  const [cloudSyncMsg, setCloudSyncMsg] = useState<string | null>(null);
  const [syncingCloud, setSyncingCloud] = useState(false);
  const [savedAudits, setSavedAudits] = useState<SavedAuditSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [audit, setAudit] = useState<Audit | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [reportMode, setReportMode] = useState<'executive' | 'technical'>('executive');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [severityFilter, setSeverityFilter] = useState<string>('all');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [expandedFindingIds, setExpandedFindingIds] = useState<Record<string, boolean>>({});
  const [copiedCssIdx, setCopiedCssIdx] = useState<number | null>(null);
  const [patchingId, setPatchingId] = useState<string | null>(null);

  const refreshSavedLists = async () => {
    try {
      const [audRes, projRes] = await Promise.all([
        fetch('/api/v1/audits'),
        fetch('/api/v1/projects'),
      ]);
      if (audRes.ok) {
        const d = await audRes.json();
        setSavedAudits(d.audits || []);
      }
      if (projRes.ok) {
        const p = await projRes.json();
        setProjects(p.projects || []);
      }
    } catch {
      // ignore initial fetch hiccups
    }
  };

  useEffect(() => {
    refreshSavedLists();
  }, []);

  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) {
      setCloudProjects([]);
      return;
    }
    listCloudProjects(user.uid)
      .then((list) => {
        setCloudProjects(list);
        if (list.length > 0 && !cloudProjectTarget) {
          setCloudProjectTarget(list[0].id);
        }
      })
      .catch(() => {
        // leave local audits unaffected if cloud list fails
      });
  }, [authReady, user?.uid, user?.emailVerified]);

  const handleSaveToCloud = async () => {
    if (!audit || !user || !user.emailVerified || !cloudProjectTarget) return;
    setSyncingCloud(true);
    setCloudSyncMsg(null);
    try {
      await saveAuditToCloudProject(user.uid, cloudProjectTarget, audit);
      setCloudSyncMsg('Diagnóstico guardado en tu proyecto privado en la nube.');
    } catch {
      setCloudSyncMsg('No se pudo sincronizar con Firestore. Comprueba conexión y permisos.');
    } finally {
      setSyncingCloud(false);
    }
  };

  useEffect(() => {
    if (initialUrl) {
      setUrlInput(initialUrl);
    }
  }, [initialUrl]);

  const runUrlAudit = async (targetUrl: string, overrideMode?: 'rendered' | 'static' | 'multi-page') => {
    const cleaned = normalizeAuditUrlInput(targetUrl);
    if (!cleaned) return;
    if (cleaned !== targetUrl) {
      setUrlInput(cleaned);
    }
    const modeToSend = overrideMode ?? (auditMode === 'uploaded-html' ? 'rendered' : auditMode);

    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/v1/audits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: cleaned,
          mode: modeToSend,
          maxPages: modeToSend === 'multi-page' ? maxPages : undefined,
          journeyType: journeyType !== 'general' ? journeyType : undefined,
          includeEmployment,
          projectId: selectedProjectId || undefined,
        }),
      });
      const data = await safeParseJson<Audit | ApiError>(res);
      if (!res.ok || !data) {
        setError(
          (data as ApiError | null) || {
            code: `HTTP_${res.status}`,
            message: `Audit endpoint returned status ${res.status}`,
            userMessage: 'No se pudo completar la auditoría por una respuesta inesperada del servidor.',
            retryable: true,
            requestId: 'client',
          }
        );
        setAudit(null);
      } else {
        setAudit(data as Audit);
        refreshSavedLists();
      }
    } catch {
      setError({
        code: 'NETWORK_ERROR',
        message: 'Failed to reach audit endpoint',
        userMessage: 'No se pudo conectar con el servidor de análisis. Comprueba tu conexión o prueba el modo Demo.',
        retryable: true,
        requestId: 'client',
      });
    } finally {
      setLoading(false);
    }
  };

  const runUploadedHtmlAudit = async () => {
    if (!uploadHtml.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/v1/audits/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: uploadTitle.trim() || 'documento-subido.html',
          html: uploadHtml,
          journeyType: journeyType !== 'general' ? journeyType : undefined,
          includeEmployment,
          projectId: selectedProjectId || undefined,
        }),
      });
      const data = await safeParseJson<Audit | ApiError>(res);
      if (!res.ok || !data) {
        setError(
          (data as ApiError | null) || {
            code: `HTTP_${res.status}`,
            message: `Upload endpoint returned status ${res.status}`,
            userMessage: 'No se pudo analizar el documento HTML subido.',
            retryable: true,
            requestId: 'client',
          }
        );
        setAudit(null);
      } else {
        setAudit(data as Audit);
        refreshSavedLists();
      }
    } catch {
      setError({
        code: 'UPLOAD_FAILED',
        message: 'Failed to analyse uploaded HTML',
        userMessage: 'No se pudo analizar el documento HTML subido.',
        retryable: true,
        requestId: 'client',
      });
    } finally {
      setLoading(false);
    }
  };

  const runSelfCheck = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/v1/audits/self-check', { method: 'POST' });
      const data = await safeParseJson<Audit | ApiError>(res);
      if (!res.ok || !data) {
        setError(
          (data as ApiError | null) || {
            code: 'SELF_CHECK_ERROR',
            message: 'Self-check failed',
            userMessage: 'La autoinspección local no pudo completarse en este momento.',
            retryable: true,
            requestId: 'client',
          }
        );
      } else {
        setAudit(data as Audit);
        refreshSavedLists();
      }
    } catch {
      setError({
        code: 'SELF_CHECK_ERROR',
        message: 'Self-check request failed',
        userMessage: 'No se pudo ejecutar la autoinspección local en este momento.',
        retryable: true,
        requestId: 'client',
      });
    } finally {
      setLoading(false);
    }
  };

  const loadSavedAudit = async (auditId: string) => {
    if (!auditId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/v1/audits/${encodeURIComponent(auditId)}`);
      const data = await safeParseJson<Audit | ApiError>(res);
      if (res.ok && data) {
        setAudit(data as Audit);
      } else {
        setError(
          (data as ApiError | null) || {
            code: 'NOT_FOUND',
            message: 'Saved audit could not be loaded',
            userMessage: 'No se pudo cargar ese diagnóstico guardado.',
            retryable: false,
            requestId: 'client',
          }
        );
      }
    } catch {
      setError({
        code: 'NETWORK_ERROR',
        message: 'Failed to load saved audit',
        userMessage: 'Error de conexión al abrir el diagnóstico guardado.',
        retryable: true,
        requestId: 'client',
      });
    } finally {
      setLoading(false);
    }
  };

  const handlePatchFinding = async (
    findingId: string,
    patch: { status?: AuditFinding['status']; responsibleRole?: ResponsibleRole }
  ) => {
    if (!audit) return;
    setPatchingId(findingId);
    try {
      const res = await fetch(`/api/v1/audits/${audit.id}/findings/${findingId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      if (res.ok) {
        const updated = (await res.json()) as AuditFinding;
        setAudit((prev) =>
          prev
            ? {
                ...prev,
                findings: prev.findings.map((f) => (f.id === findingId ? updated : f)),
              }
            : null
        );
      }
    } finally {
      setPatchingId(null);
    }
  };

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadTitle(file.name);
    const text = await file.text();
    setUploadHtml(text.slice(0, 440_000));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (auditMode === 'uploaded-html') {
      runUploadedHtmlAudit();
    } else {
      runUrlAudit(urlInput);
    }
  };

  const filteredFindings = audit
    ? audit.findings.filter((f) => {
        if (categoryFilter !== 'all' && f.category !== categoryFilter) return false;
        if (severityFilter !== 'all' && f.severity !== severityFilter) return false;
        if (roleFilter !== 'all' && (f.responsibleRole || 'developer') !== roleFilter) return false;
        return true;
      })
    : [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[var(--border)] pb-6">
        <div className="space-y-2 max-w-3xl">
          <p className="text-xs font-semibold text-[var(--interactive)]">
            Comprensia Audit · Diagnóstico renderizado, estático, multipágina o por archivo
          </p>
          <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">
            Banco de diagnóstico de accesibilidad, claridad y peso
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Inspecciona en navegador Chromium sin cabeza (con bloqueo SSRF en subpeticiones, axe-core, contraste CSS computado, teclado Tab y reflow 390px), HTML estático o documento HTML local.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {savedAudits.length > 0 && (
            <div>
              <label htmlFor="load-saved-audit" className="sr-only">
                Cargar auditoría guardada
              </label>
              <select
                id="load-saved-audit"
                defaultValue=""
                onChange={(e) => {
                  if (e.target.value) loadSavedAudit(e.target.value);
                }}
                className="min-h-10 px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] text-xs font-medium"
              >
                <option value="">Abrir diagnóstico guardado ({savedAudits.length})</option>
                {savedAudits.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.mode} · {s.pageTitle.slice(0, 34)} ({s.findingsCount})
                  </option>
                ))}
              </select>
            </div>
          )}

          <button
            type="button"
            onClick={runSelfCheck}
            disabled={loading}
            className="min-h-10 px-4 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--interactive)] cursor-pointer whitespace-nowrap"
          >
            Autoinspección de Comprensia
          </button>
        </div>
      </header>

      {/* Configuration & Input Workbench */}
      <section className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 space-y-5">
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Mode selector */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
            <div>
              <label htmlFor="audit-mode" className="block text-xs font-semibold mb-1 text-[var(--text-secondary)]">
                Motor de análisis
              </label>
              <select
                id="audit-mode"
                value={auditMode}
                onChange={(e) => setAuditMode(e.target.value as AuditInputMode)}
                className="w-full min-h-10 px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface)]"
              >
                <option value="rendered">Navegador real (Chromium + axe-core)</option>
                <option value="static">HTML estático rápido</option>
                <option value="multi-page">Multipágina (mismo origen)</option>
                <option value="uploaded-html">Subir o pegar archivo HTML</option>
              </select>
            </div>

            <div>
              <label htmlFor="audit-journey" className="block text-xs font-semibold mb-1 text-[var(--text-secondary)]">
                Tipo de recorrido / tarea
              </label>
              <select
                id="audit-journey"
                value={journeyType}
                onChange={(e) => setJourneyType(e.target.value as JourneyOption)}
                className="w-full min-h-10 px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface)]"
              >
                <option value="general">General informativo</option>
                <option value="contact">Contacto / Solicitud</option>
                <option value="appointment">Cita previa / Reserva</option>
                <option value="purchase-checkout">Compra / Checkout (no transaccional)</option>
                <option value="cancellation">Baja / Cancelación</option>
                <option value="job-application">Oferta o candidatura de empleo</option>
                <option value="consent-privacy">Privacidad / Consentimiento</option>
              </select>
            </div>

            <div>
              <label htmlFor="audit-project" className="block text-xs font-semibold mb-1 text-[var(--text-secondary)]">
                Proyecto asociado (opcional)
              </label>
              <select
                id="audit-project"
                value={selectedProjectId}
                onChange={(e) => setSelectedProjectId(e.target.value)}
                className="w-full min-h-10 px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface)]"
              >
                <option value="">Sin proyecto</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            {auditMode === 'multi-page' ? (
              <div>
                <label htmlFor="audit-max-pages" className="block text-xs font-semibold mb-1 text-[var(--text-secondary)]">
                  Máximo de páginas mismo origen
                </label>
                <select
                  id="audit-max-pages"
                  value={maxPages}
                  onChange={(e) => setMaxPages(Number(e.target.value))}
                  className="w-full min-h-10 px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface)]"
                >
                  <option value={2}>2 páginas</option>
                  <option value={3}>3 páginas</option>
                  <option value={4}>4 páginas</option>
                </select>
              </div>
            ) : (
              <div className="flex items-end pb-1">
                <label className="inline-flex items-center gap-2 text-xs text-[var(--text-primary)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeEmployment}
                    onChange={(e) => setIncludeEmployment(e.target.checked)}
                  />
                  <span>Activar revisión inclusiva de oferta de empleo</span>
                </label>
              </div>
            )}
          </div>

          {auditMode === 'uploaded-html' ? (
            <div className="space-y-3 border-t border-[var(--border)] pt-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 flex-1 min-w-[240px]">
                  <label htmlFor="upload-title" className="text-xs font-semibold whitespace-nowrap">
                    Nombre del documento:
                  </label>
                  <input
                    id="upload-title"
                    type="text"
                    value={uploadTitle}
                    onChange={(e) => setUploadTitle(e.target.value)}
                    className="flex-1 min-h-10 px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-sm"
                  />
                </div>
                <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-xs font-semibold cursor-pointer hover:border-[var(--interactive)]">
                  <FileUp size={15} aria-hidden="true" />
                  <span>Cargar archivo .html</span>
                  <input
                    type="file"
                    accept=".html,.htm,text/html"
                    onChange={handleFilePick}
                    className="sr-only"
                  />
                </label>
              </div>
              <label htmlFor="upload-html-textarea" className="sr-only">
                Código HTML a analizar
              </label>
              <textarea
                id="upload-html-textarea"
                rows={7}
                value={uploadHtml}
                onChange={(e) => setUploadHtml(e.target.value)}
                className="w-full p-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] font-mono text-xs"
              />
              <button
                type="submit"
                disabled={loading || !uploadHtml.trim()}
                className="inline-flex items-center justify-center gap-2 min-h-11 px-6 py-2.5 rounded-lg font-semibold bg-[var(--interactive)] text-white hover:bg-[var(--interactive-hover)] disabled:opacity-50 cursor-pointer"
              >
                {loading ? <Loader2 size={18} className="animate-spin" aria-hidden="true" /> : <Search size={18} aria-hidden="true" />}
                {loading ? 'Analizando HTML...' : 'Analizar documento HTML local'}
              </button>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row gap-3">
              <label htmlFor="audit-url-input" className="sr-only">
                Dirección URL pública (http o https)
              </label>
              <input
                id="audit-url-input"
                type="text"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://example.org"
                className="flex-1 min-h-11 px-4 py-2.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)]"
              />
              <button
                type="submit"
                disabled={loading || !urlInput.trim()}
                className="inline-flex items-center justify-center gap-2 min-h-11 px-6 py-2.5 rounded-lg font-semibold bg-[var(--interactive)] text-white hover:bg-[var(--interactive-hover)] disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                {loading ? (
                  <>
                    <Loader2 size={18} className="animate-spin" aria-hidden="true" />
                    Analizando...
                  </>
                ) : (
                  <>
                    <Search size={18} aria-hidden="true" />
                    Ejecutar diagnóstico
                  </>
                )}
              </button>
            </div>
          )}
        </form>

        {auditMode !== 'uploaded-html' && (
          <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--text-secondary)]">
            <span>Pruebas rápidas:</span>
            <button
              type="button"
              onClick={() => {
                setUrlInput('https://example.org');
                runUrlAudit('https://example.org');
              }}
              className="underline hover:text-[var(--text-primary)] cursor-pointer"
            >
              example.org (pública)
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => {
                setUrlInput('https://asociacionarrabal.org/inclusion');
                runUrlAudit('https://asociacionarrabal.org/inclusion');
              }}
              className="underline hover:text-[var(--text-primary)] cursor-pointer"
            >
              asociacionarrabal.org/inclusion
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => {
                setUrlInput('http://127.0.0.1:3000');
                runUrlAudit('http://127.0.0.1:3000');
              }}
              className="underline hover:text-[var(--text-primary)] cursor-pointer"
            >
              Probar bloqueo SSRF (127.0.0.1)
            </button>
          </div>
        )}
      </section>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-[var(--danger)] bg-[var(--surface-elevated)] p-6 space-y-2"
        >
          <div className="flex items-center gap-2 font-semibold text-[var(--danger)]">
            <AlertCircle size={20} aria-hidden="true" />
            <span>No se pudo analizar el destino ({error.code})</span>
          </div>
          <p className="text-sm text-[var(--text-primary)]">{error.userMessage}</p>
          <details className="text-xs text-[var(--text-muted)] pt-1">
            <summary className="cursor-pointer">Detalle técnico</summary>
            <p className="mt-1 font-mono">
              {error.message} · Request ID: {error.requestId}
            </p>
          </details>
        </div>
      )}

      {!audit && !error && !loading && (
        <section className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-8 space-y-2">
          <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
            Introduce una URL o carga un HTML local para iniciar el diagnóstico
          </h2>
          <p className="text-sm text-[var(--text-secondary)]">
            En modo navegador real (Chromium), el servidor mide estilos computados, contraste RGB real, recorrido Tab, tamaños táctiles, desbordamiento en móvil (390px), multimedia y árbol completo con axe-core.
          </p>
        </section>
      )}

      {audit && (
        <div className="space-y-8">
          {/* Header + Exports */}
          <section className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[var(--border)] pb-4">
              <div className="space-y-1">
                <p className="text-xs font-mono text-[var(--interactive)]">
                  {audit.environment.stateLabel} · Modo {audit.mode}
                  {audit.environment.browserEngine ? ` · ${audit.environment.browserEngine}` : ''}
                </p>
                <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
                  {audit.pageTitle}
                </h2>
                <p className="text-xs text-[var(--text-muted)] break-all">
                  Destino: {audit.targetUrl} · Idioma declarado: {audit.documentLanguage ?? 'no declarado'} · {audit.scopeLabel}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <div className="inline-flex rounded-lg border border-[var(--border)] p-1 bg-[var(--surface)]">
                  <button
                    type="button"
                    onClick={() => setReportMode('executive')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded cursor-pointer ${
                      reportMode === 'executive'
                        ? 'bg-[var(--surface-elevated)] text-[var(--text-primary)] shadow-sm'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    Ejecutivo
                  </button>
                  <button
                    type="button"
                    onClick={() => setReportMode('technical')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded cursor-pointer ${
                      reportMode === 'technical'
                        ? 'bg-[var(--surface-elevated)] text-[var(--text-primary)] shadow-sm'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    Técnico
                  </button>
                </div>

                {(['html', 'md', 'csv', 'json'] as const).map((fmt) => (
                  <a
                    key={fmt}
                    href={`/api/v1/audits/${audit.id}/export?format=${fmt}&mode=${reportMode}`}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-[var(--border)] text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--interactive)] uppercase"
                  >
                    <Download size={14} aria-hidden="true" />
                    {fmt}
                  </a>
                ))}

                {navigate ? (
                  <button
                    type="button"
                    onClick={() => navigate('/report', `?id=${encodeURIComponent(audit.id)}&mode=${reportMode}`)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0F2D4A] text-white text-xs font-semibold hover:opacity-95 cursor-pointer whitespace-nowrap"
                  >
                    <Printer size={14} aria-hidden="true" />
                    Informe ejecutivo PDF
                  </button>
                ) : (
                  <a
                    href={`/api/v1/audits/${audit.id}/export?format=html&mode=${reportMode}&autoprint=1`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0F2D4A] text-white text-xs font-semibold hover:opacity-95 whitespace-nowrap"
                  >
                    <Printer size={14} aria-hidden="true" />
                    Informe ejecutivo PDF
                  </a>
                )}
              </div>
            </div>

            {user && user.emailVerified && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-[var(--text-primary)]">Cuenta privada conectada:</span>
                  {cloudProjects.length > 0 ? (
                    <>
                      <label htmlFor="cloud-project-sync" className="sr-only">
                        Proyecto en la nube
                      </label>
                      <select
                        id="cloud-project-sync"
                        value={cloudProjectTarget}
                        onChange={(e) => setCloudProjectTarget(e.target.value)}
                        className="min-h-8 px-2.5 py-1 rounded border border-[var(--border)] bg-[var(--surface-elevated)]"
                      >
                        {cloudProjects.map((cp) => (
                          <option key={cp.id} value={cp.id}>
                            {cp.name}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        disabled={syncingCloud}
                        onClick={handleSaveToCloud}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[var(--interactive)] text-white font-semibold hover:bg-[var(--interactive-hover)] disabled:opacity-50 cursor-pointer"
                      >
                        <CloudUpload size={14} aria-hidden="true" />
                        {syncingCloud ? 'Guardando...' : 'Guardar en nube'}
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => navigate?.('/projects')}
                      className="underline text-[var(--interactive)] font-semibold cursor-pointer"
                    >
                      Crea un proyecto en la nube en /projects para guardar este diagnóstico
                    </button>
                  )}
                </div>
                {cloudSyncMsg && <span className="font-medium text-[var(--text-secondary)]">{cloudSyncMsg}</span>}
              </div>
            )}

            {/* Measured Telemetry Row */}
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 tabular-nums">
              <div className="p-4 rounded-lg bg-[var(--surface)] border border-[var(--border)]">
                <p className="text-xs text-[var(--text-muted)]">Hallazgos detectados</p>
                <p className="font-mono text-2xl font-bold">{audit.findings.length}</p>
              </div>
              <div className="p-4 rounded-lg bg-[var(--surface)] border border-[var(--border)]">
                <p className="text-xs text-[var(--text-muted)]">
                  {audit.mode === 'rendered' ? 'Transferencia total' : 'Peso HTML medido'}
                </p>
                <p className="font-mono text-2xl font-bold">
                  {(audit.assets.totalTransferBytes / 1024).toFixed(1)} KB
                </p>
                {audit.mode === 'rendered' && (
                  <p className="text-[11px] text-[var(--text-muted)]">
                    DOM HTML: {(audit.assets.htmlBytes / 1024).toFixed(1)} KB
                  </p>
                )}
              </div>
              <div className="p-4 rounded-lg bg-[var(--surface)] border border-[var(--border)]">
                <p className="text-xs text-[var(--text-muted)]">Palabras / frase</p>
                <p className="font-mono text-2xl font-bold">
                  {audit.languageSummary.avgWordsPerSentence}
                </p>
              </div>
              <div className="p-4 rounded-lg bg-[var(--surface)] border border-[var(--border)]">
                <p className="text-xs text-[var(--text-muted)]">Fernández-Huerta / INFLESZ</p>
                <p className="font-mono text-sm font-bold pt-1">
                  {audit.languageSummary.fernandezHuertaScore !== null &&
                  audit.languageSummary.fernandezHuertaScore !== undefined
                    ? `${audit.languageSummary.fernandezHuertaScore} (${audit.languageSummary.infleszLevel})`
                    : '< 40 palabras (n/d)'}
                </p>
              </div>
              <div className="p-4 rounded-lg bg-[var(--surface)] border border-[var(--border)]">
                <p className="text-xs text-[var(--text-muted)]">Índice experimental</p>
                <p className="font-mono text-sm font-semibold pt-1">
                  {audit.comprensiaIndex.overall !== null
                    ? `${audit.comprensiaIndex.overall}/100 (exp.)`
                    : 'No disponible (<40% cob.)'}
                </p>
              </div>
            </div>

            {/* Rendered Browser Telemetry + Screenshot */}
            {audit.renderedTelemetry && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 border-t border-[var(--border)] pt-6">
                <div className="lg:col-span-7 space-y-3">
                  <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
                    Telemetría medida en navegador Chromium
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left border-collapse tabular-nums">
                      <thead>
                        <tr className="border-b border-[var(--border)] text-[var(--text-muted)]">
                          <th className="py-2 pr-3">Comprobación real</th>
                          <th className="py-2 pl-3 text-right">Resultado medido</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr className="border-b border-[var(--border)]">
                          <td className="py-2 pr-3">Recorrido teclado Tab (12 pulsaciones)</td>
                          <td className="py-2 pl-3 text-right font-mono">
                            {audit.renderedTelemetry.keyboardTabStops} saltos · sin foco visible:{' '}
                            {audit.renderedTelemetry.focusMissingCount} · trampa:{' '}
                            {audit.renderedTelemetry.potentialKeyboardTrap ? 'Sí' : 'No detectada'}
                          </td>
                        </tr>
                        <tr className="border-b border-[var(--border)]">
                          <td className="py-2 pr-3">Reflow móvil en 390px</td>
                          <td className="py-2 pl-3 text-right font-mono">
                            {audit.renderedTelemetry.mobileOverflowPx > 0
                              ? `Desbordamiento +${audit.renderedTelemetry.mobileOverflowPx} px`
                              : '0 px desbordamiento'}
                          </td>
                        </tr>
                        <tr className="border-b border-[var(--border)]">
                          <td className="py-2 pr-3">Objetivos interactivos &lt; 24×24 px</td>
                          <td className="py-2 pl-3 text-right font-mono">
                            {audit.renderedTelemetry.undersizedTargetsCount} de{' '}
                            {audit.renderedTelemetry.interactiveTargetsCount}
                          </td>
                        </tr>
                        <tr className="border-b border-[var(--border)]">
                          <td className="py-2 pr-3">Regla prefers-reduced-motion</td>
                          <td className="py-2 pl-3 text-right font-mono">
                            {audit.renderedTelemetry.prefersReducedMotionCss ? 'Detectada' : 'Ausente'}
                          </td>
                        </tr>
                        <tr className="border-b border-[var(--border)]">
                          <td className="py-2 pr-3">Multimedia sin subtítulos / autoplay</td>
                          <td className="py-2 pl-3 text-right font-mono">
                            {audit.renderedTelemetry.mediaWithoutCaptionsCount} sin subtítulos ·{' '}
                            {audit.renderedTelemetry.autoplayMediaCount} autoplay
                          </td>
                        </tr>
                        <tr>
                          <td className="py-2 pr-3">Controles de formulario sin etiqueta</td>
                          <td className="py-2 pl-3 text-right font-mono">
                            {audit.renderedTelemetry.unlabelledFormsCount}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                  {audit.renderedTelemetry.accessibilityWidgetDetected && (
                    <div className="p-3 rounded-lg border border-[var(--warning)] text-xs text-[var(--warning)] flex items-start gap-2">
                      <ShieldAlert size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
                      <span>
                        Detectado posible widget/overlay externo ({audit.renderedTelemetry.accessibilityWidgetDetected}). Un overlay no corrige el DOM subyacente ni garantiza cumplimiento legal WCAG/EAA.
                      </span>
                    </div>
                  )}
                </div>

                {audit.screenshotDataUrl && (
                  <div className="lg:col-span-5 space-y-2">
                    <p className="text-xs font-semibold text-[var(--text-muted)]">
                      Captura renderizada (1280×800)
                    </p>
                    <img
                      src={audit.screenshotDataUrl}
                      alt={`Captura visual de ${audit.pageTitle}`}
                      className="w-full rounded-lg border border-[var(--border)] object-cover max-h-64"
                    />
                  </div>
                )}
              </div>
            )}
          </section>

          {/* 10 Universal Accessibility Dimensions Table */}
          {audit.dimensions && audit.dimensions.length > 0 && (
            <section className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 space-y-4">
              <div className="space-y-1">
                <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
                  Matriz de 10 dimensiones de comprensibilidad y accesibilidad universal
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Conteo real de barreras confirmadas, indicios potenciales, bloqueos críticos y requisitos pendientes de prueba humana.
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs sm:text-sm text-left border-collapse tabular-nums">
                  <thead>
                    <tr className="border-b border-[var(--border)] text-xs text-[var(--text-muted)]">
                      <th className="py-2.5 pr-4">Dimensión</th>
                      <th className="py-2.5 px-3 text-right">Confirmadas</th>
                      <th className="py-2.5 px-3 text-right">Potenciales</th>
                      <th className="py-2.5 px-3 text-right">Críticas</th>
                      <th className="py-2.5 px-3 text-right">Comprobados</th>
                      <th className="py-2.5 px-3 text-right">Sin probar</th>
                      <th className="py-2.5 pl-4">Evidencia</th>
                    </tr>
                  </thead>
                  <tbody>
                    {audit.dimensions.map((d) => (
                      <tr key={d.dimension} className="border-b border-[var(--border)] last:border-b-0">
                        <td className="py-2.5 pr-4 font-semibold text-[var(--text-primary)]">
                          {d.label}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono">{d.confirmedBarriers}</td>
                        <td className="py-2.5 px-3 text-right font-mono">{d.potentialBarriers}</td>
                        <td className="py-2.5 px-3 text-right font-mono font-semibold text-[var(--danger)]">
                          {d.criticalBlockers}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono">{d.testedRequirements}</td>
                        <td className="py-2.5 px-3 text-right font-mono">{d.untestedRequirements}</td>
                        <td className="py-2.5 pl-4 text-xs text-[var(--text-secondary)]">
                          {d.evidenceQuality}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Measured CSS Contrast Table */}
          {audit.renderedTelemetry && audit.renderedTelemetry.contrastFailuresMeasured.length > 0 && (
            <section className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 space-y-4">
              <div className="space-y-1">
                <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
                  Fallos de contraste computado medidos ({audit.renderedTelemetry.contrastFailuresMeasured.length})
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Calculado sobre los colores RGB reales renderizados en el navegador según WCAG 2.2 AA.
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse tabular-nums">
                  <thead>
                    <tr className="border-b border-[var(--border)] text-[var(--text-muted)]">
                      <th className="py-2 pr-3">Muestra / Selector</th>
                      <th className="py-2 px-3">Colores reales</th>
                      <th className="py-2 px-3 text-right">Medido / Mínimo</th>
                      <th className="py-2 px-3">Alternativa</th>
                      <th className="py-2 pl-3 text-right">CSS sugerido</th>
                    </tr>
                  </thead>
                  <tbody>
                    {audit.renderedTelemetry.contrastFailuresMeasured.map((cf, idx) => (
                      <tr key={idx} className="border-b border-[var(--border)] last:border-b-0">
                        <td className="py-2.5 pr-3">
                          <p className="font-semibold text-[var(--text-primary)]">{cf.textSample}</p>
                          <p className="font-mono text-[11px] text-[var(--text-muted)]">{cf.selector}</p>
                        </td>
                        <td className="py-2.5 px-3 font-mono">
                          <span
                            className="inline-block w-3 h-3 rounded border border-black/20 align-middle mr-1"
                            style={{ backgroundColor: cf.fgHex }}
                          />
                          {cf.fgHex} /{' '}
                          <span
                            className="inline-block w-3 h-3 rounded border border-black/20 align-middle mx-1"
                            style={{ backgroundColor: cf.bgHex }}
                          />
                          {cf.bgHex}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-semibold text-[var(--danger)]">
                          {cf.ratio}:1 / {cf.requiredRatio}:1
                        </td>
                        <td className="py-2.5 px-3 font-mono">{cf.suggestedFg}</td>
                        <td className="py-2.5 pl-3 text-right">
                          <button
                            type="button"
                            onClick={async () => {
                              const ok = await copyToClipboardSafe(
                                `${cf.selector} { color: ${cf.suggestedFg}; /* >= ${cf.requiredRatio}:1 sobre ${cf.bgHex} */ }`
                              );
                              if (ok) {
                                setCopiedCssIdx(idx);
                                setTimeout(() => setCopiedCssIdx(null), 1500);
                              }
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[var(--border)] hover:border-[var(--interactive)] cursor-pointer"
                          >
                            {copiedCssIdx === idx ? <Check size={12} /> : <Copy size={12} />}
                            {copiedCssIdx === idx ? 'Copiado' : 'Copiar CSS'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Multi-Page Summary + Root Causes */}
          {((audit.pagesAudited && audit.pagesAudited.length > 1) ||
            (audit.rootCauses && audit.rootCauses.length > 0)) && (
            <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {audit.pagesAudited && audit.pagesAudited.length > 0 && (
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 space-y-3">
                  <h2 className="font-display text-lg font-bold">
                    Páginas inspeccionadas ({audit.pagesAudited.length})
                  </h2>
                  <table className="w-full text-xs text-left border-collapse tabular-nums">
                    <thead>
                      <tr className="border-b border-[var(--border)] text-[var(--text-muted)]">
                        <th className="py-2 pr-2">Página</th>
                        <th className="py-2 px-2 text-right">Peso</th>
                        <th className="py-2 pl-2 text-right">Hallazgos</th>
                      </tr>
                    </thead>
                    <tbody>
                      {audit.pagesAudited.map((p) => (
                        <tr key={p.url} className="border-b border-[var(--border)] last:border-b-0">
                          <td className="py-2 pr-2 break-all">{p.url}</td>
                          <td className="py-2 px-2 text-right font-mono">{(p.bytes / 1024).toFixed(1)} KB</td>
                          <td className="py-2 pl-2 text-right font-mono">{p.findingsCount}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {audit.rootCauses && audit.rootCauses.length > 0 && (
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 space-y-3">
                  <h2 className="font-display text-lg font-bold">
                    Causas raíz agrupadas ({audit.rootCauses.length})
                  </h2>
                  <table className="w-full text-xs text-left border-collapse tabular-nums">
                    <thead>
                      <tr className="border-b border-[var(--border)] text-[var(--text-muted)]">
                        <th className="py-2 pr-2">Patrón</th>
                        <th className="py-2 pl-2 text-right">Incidencias</th>
                      </tr>
                    </thead>
                    <tbody>
                      {audit.rootCauses.map((rc) => (
                        <tr key={rc.key} className="border-b border-[var(--border)] last:border-b-0">
                          <td className="py-2 pr-2 font-medium">{rc.label}</td>
                          <td className="py-2 pl-2 text-right font-mono font-semibold">{rc.count}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {/* Journey / Employment Optional Screening Panels */}
          {(audit.journeySummary || audit.employmentSummary) && (
            <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {audit.journeySummary && (
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 space-y-2 text-sm">
                  <h2 className="font-display text-lg font-bold">
                    Inspección de recorrido: {audit.journeySummary.journeyType}
                  </h2>
                  <p className="text-xs text-[var(--text-muted)]">
                    {audit.journeySummary.nonTransactionalNotice}
                  </p>
                  <p className="text-xs font-mono tabular-nums">
                    Pasos estimados: {audit.journeySummary.estimatedSteps} · Decisiones:{' '}
                    {audit.journeySummary.decisionsRequired} · Controles bloqueantes:{' '}
                    {audit.journeySummary.blockingControlsCount}
                  </p>
                  {audit.journeySummary.potentialAbandonmentRisks.length > 0 && (
                    <ul className="list-disc pl-5 text-xs text-[var(--text-secondary)] space-y-1">
                      {audit.journeySummary.potentialAbandonmentRisks.map((r, i) => (
                        <li key={i}>{r}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {audit.employmentSummary && (
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 space-y-2 text-sm">
                  <h2 className="font-display text-lg font-bold">
                    Barreras inclusivas en procesos de empleo
                  </h2>
                  <p className="text-xs text-[var(--warning)] font-semibold">
                    {audit.employmentSummary.nonProfilingNotice}
                  </p>
                  <ul className="list-disc pl-5 text-xs text-[var(--text-secondary)] space-y-1">
                    {audit.employmentSummary.hrRecommendations.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          )}

          {/* Coverage Matrix */}
          <section className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
            <div className="space-y-2">
              <h3 className="font-semibold text-[var(--text-primary)]">
                Cobertura automática ejecutada
              </h3>
              <ul className="list-disc pl-5 space-y-1 text-xs text-[var(--text-secondary)]">
                {audit.coverage.automatedChecksRun.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
            <div className="space-y-2">
              <h3 className="font-semibold text-[var(--text-primary)]">
                Requiere revisión humana
              </h3>
              <ul className="list-disc pl-5 space-y-1 text-xs text-[var(--text-secondary)]">
                {audit.coverage.manualReviewRequired.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
            <div className="space-y-2">
              <h3 className="font-semibold text-[var(--text-primary)]">
                No evaluado (fuera de alcance)
              </h3>
              <ul className="list-disc pl-5 space-y-1 text-xs text-[var(--text-secondary)]">
                {audit.coverage.notEvaluated.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          </section>

          {/* Findings Triage Table */}
          <section className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border)] pb-4">
              <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
                Hallazgos y triage persistente ({filteredFindings.length})
              </h2>
              <div className="flex flex-wrap gap-2 text-xs">
                <label htmlFor="filter-cat" className="sr-only">Categoría</label>
                <select
                  id="filter-cat"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="min-h-9 px-2.5 py-1.5 rounded border border-[var(--border)] bg-[var(--surface)]"
                >
                  <option value="all">Todas las categorías</option>
                  <option value="perceivable">Perceptible</option>
                  <option value="operable">Operable</option>
                  <option value="understandable">Comprensible</option>
                  <option value="robust">Robusto</option>
                  <option value="language">Lenguaje</option>
                  <option value="sustainability">Sostenibilidad</option>
                  <option value="governance">Gobernanza</option>
                </select>

                <label htmlFor="filter-sev" className="sr-only">Severidad</label>
                <select
                  id="filter-sev"
                  value={severityFilter}
                  onChange={(e) => setSeverityFilter(e.target.value)}
                  className="min-h-9 px-2.5 py-1.5 rounded border border-[var(--border)] bg-[var(--surface)]"
                >
                  <option value="all">Toda severidad</option>
                  <option value="critical">Crítica</option>
                  <option value="serious">Grave</option>
                  <option value="moderate">Moderada</option>
                  <option value="minor">Menor</option>
                  <option value="info">Informativa</option>
                </select>

                <label htmlFor="filter-role" className="sr-only">Rol responsable</label>
                <select
                  id="filter-role"
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                  className="min-h-9 px-2.5 py-1.5 rounded border border-[var(--border)] bg-[var(--surface)]"
                >
                  <option value="all">Todos los roles</option>
                  {ROLE_OPTIONS.map((r) => (
                    <option key={r.value} value={r.value}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {filteredFindings.length === 0 ? (
              <p className="text-sm text-[var(--text-secondary)] py-4">
                No hay hallazgos con este filtro. Recuerda que la ausencia de alertas automáticas no equivale a conformidad WCAG completa.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs sm:text-sm text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--border)] text-xs text-[var(--text-muted)]">
                      <th className="py-2.5 pr-3">Severidad / Tipo</th>
                      <th className="py-2.5 px-3">Hallazgo y recomendación</th>
                      <th className="py-2.5 px-3">Rol</th>
                      <th className="py-2.5 pl-3">Estado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredFindings.map((f) => {
                      const expanded = Boolean(expandedFindingIds[f.id]) || reportMode === 'technical';
                      return (
                        <tr key={f.id} className="border-b border-[var(--border)] last:border-b-0 align-top">
                          <td className="py-3.5 pr-3 whitespace-nowrap">
                            <p className="font-mono text-xs font-bold uppercase text-[var(--text-primary)]">
                              {f.severity}
                            </p>
                            <p className="text-[11px] text-[var(--text-muted)]">{f.category}</p>
                            <p className="text-[11px] text-[var(--text-muted)]">{f.classification}</p>
                          </td>
                          <td className="py-3.5 px-3 space-y-1.5">
                            <p className="font-semibold text-[var(--text-primary)]">{f.title}</p>
                            <p className="text-xs text-[var(--text-secondary)]">{f.description}</p>
                            <p className="text-xs text-[var(--text-primary)]">
                              <strong>Acción:</strong> {f.recommendation}
                            </p>

                            <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] text-[var(--text-muted)]">
                              <span>Normas: {f.standardReferences.join(', ') || 'WCAG 2.2'}</span>
                              {(f.selector || f.htmlSnippet || f.codeSuggestion) && reportMode !== 'technical' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedFindingIds((prev) => ({
                                      ...prev,
                                      [f.id]: !prev[f.id],
                                    }))
                                  }
                                  className="inline-flex items-center gap-1 font-semibold text-[var(--interactive)] hover:underline cursor-pointer"
                                >
                                  <Code2 size={12} aria-hidden="true" />
                                  {expanded ? 'Ocultar código' : 'Ver código / selector'}
                                </button>
                              )}
                            </div>

                            {expanded && (f.selector || f.htmlSnippet || f.codeSuggestion) && (
                              <div className="mt-2 p-2.5 rounded border border-[var(--border)] bg-[var(--surface)] font-mono text-[11px] space-y-1 overflow-x-auto">
                                {f.selector && <p>Selector: {f.selector}</p>}
                                {f.htmlSnippet && <p>HTML: {f.htmlSnippet}</p>}
                                {f.codeSuggestion && (
                                  <p className="text-[var(--interactive)]">
                                    Sugerencia: {f.codeSuggestion}
                                  </p>
                                )}
                              </div>
                            )}
                          </td>
                          <td className="py-3.5 px-3">
                            <label htmlFor={`role-${f.id}`} className="sr-only">
                              Rol responsable de {f.title}
                            </label>
                            <select
                              id={`role-${f.id}`}
                              disabled={patchingId === f.id}
                              value={f.responsibleRole || 'developer'}
                              onChange={(e) =>
                                handlePatchFinding(f.id, {
                                  responsibleRole: e.target.value as ResponsibleRole,
                                })
                              }
                              className="min-h-8 px-2 py-1 rounded border border-[var(--border)] bg-[var(--surface)] text-xs"
                            >
                              {ROLE_OPTIONS.map((r) => (
                                <option key={r.value} value={r.value}>
                                  {r.label}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-3.5 pl-3">
                            <label htmlFor={`status-${f.id}`} className="sr-only">
                              Estado de {f.title}
                            </label>
                            <select
                              id={`status-${f.id}`}
                              disabled={patchingId === f.id}
                              value={f.status}
                              onChange={(e) =>
                                handlePatchFinding(f.id, {
                                  status: e.target.value as AuditFinding['status'],
                                })
                              }
                              className="min-h-8 px-2 py-1 rounded border border-[var(--border)] bg-[var(--surface)] text-xs"
                            >
                              {STATUS_OPTIONS.map((s) => (
                                <option key={s.value} value={s.value}>
                                  {s.label}
                                </option>
                              ))}
                            </select>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
