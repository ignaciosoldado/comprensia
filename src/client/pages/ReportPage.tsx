import React, { useEffect, useState } from 'react';
import { ArrowLeft, Download, Loader2, Printer } from 'lucide-react';
import type { Audit } from '../../shared/types';
import type { AppRoute } from '../components/Layout';

interface ReportPageProps {
  auditId?: string;
  initialMode?: 'executive' | 'technical';
  navigate: (to: AppRoute, query?: string) => void;
}

const ROLE_LABELS: Record<string, string> = {
  developer: 'Desarrollo',
  designer: 'Diseño / UX',
  copywriter: 'Redacción / Contenidos',
  translator: 'Traducción / L10n',
  legal: 'Legal / Cumplimiento',
  hr: 'RR. HH. / Talento',
  'customer-service': 'Atención al usuario',
  accessibility: 'Accesibilidad',
  management: 'Dirección / Producto',
};

export function ReportPage({ auditId, initialMode = 'executive', navigate }: ReportPageProps) {
  const [audit, setAudit] = useState<Audit | null>(null);
  const [mode, setMode] = useState<'executive' | 'technical'>(initialMode);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        let targetId = auditId;
        if (!targetId) {
          const listRes = await fetch('/api/v1/audits');
          if (listRes.ok) {
            const listData = await listRes.json();
            const first = (listData.audits || [])[0];
            if (first?.id) targetId = first.id;
          }
        }
        if (!targetId) targetId = 'demo-fixture-before';

        const res = await fetch(`/api/v1/audits/${encodeURIComponent(targetId)}`);
        if (!res.ok) {
          if (active) setError('No se encontró el diagnóstico solicitado para generar el informe.');
          return;
        }
        const data = (await res.json()) as Audit;
        if (active) setAudit(data);
      } catch {
        if (active) setError('No se pudo cargar el diagnóstico en este momento.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [auditId]);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 flex items-center gap-3 text-sm text-[var(--text-secondary)]">
        <Loader2 size={18} className="animate-spin" aria-hidden="true" />
        <span>Preparando informe ejecutivo imprimible...</span>
      </div>
    );
  }

  if (error || !audit) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 space-y-4">
        <p role="alert" className="text-sm font-semibold text-[var(--danger)]">
          {error || 'Informe no disponible.'}
        </p>
        <button
          type="button"
          onClick={() => navigate('/audit')}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[var(--border)] text-sm font-semibold cursor-pointer"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Volver a Auditar
        </button>
      </div>
    );
  }

  const criticalCount = audit.findings.filter(
    (f) => f.severity === 'critical' || f.severity === 'serious'
  ).length;

  const roleBuckets = new Map<string, typeof audit.findings>();
  for (const f of audit.findings) {
    const role = f.responsibleRole || 'developer';
    const arr = roleBuckets.get(role) || [];
    arr.push(f);
    roleBuckets.set(role, arr);
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Non-printing toolbar */}
      <div className="no-print rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/audit')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[var(--border)] text-xs font-semibold hover:border-[var(--interactive)] cursor-pointer"
          >
            <ArrowLeft size={15} aria-hidden="true" />
            Volver al diagnóstico
          </button>

          <div className="inline-flex rounded-lg border border-[var(--border)] p-1 bg-[var(--surface)]">
            <button
              type="button"
              onClick={() => setMode('executive')}
              className={`px-3 py-1 text-xs font-semibold rounded cursor-pointer ${
                mode === 'executive'
                  ? 'bg-[var(--surface-elevated)] text-[var(--text-primary)] shadow-sm'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              Vista ejecutiva
            </button>
            <button
              type="button"
              onClick={() => setMode('technical')}
              className={`px-3 py-1 text-xs font-semibold rounded cursor-pointer ${
                mode === 'technical'
                  ? 'bg-[var(--surface-elevated)] text-[var(--text-primary)] shadow-sm'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              Vista técnica
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={`/api/v1/audits/${audit.id}/export?format=html&mode=${mode}`}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[var(--border)] text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--interactive)]"
          >
            <Download size={14} aria-hidden="true" />
            Descargar HTML imprimible
          </a>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--interactive)] text-white text-xs font-semibold hover:bg-[var(--interactive-hover)] cursor-pointer"
          >
            <Printer size={15} aria-hidden="true" />
            Imprimir / Guardar PDF
          </button>
        </div>
      </div>

      {/* Printable A4 Executive Dossier */}
      <article className="print-dossier rounded-xl border border-[#D5DEE6] bg-white text-[#0F2D4A] p-8 sm:p-10 space-y-8">
        <header className="border-b-2 border-[#0F2D4A] pb-5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[#167D73]">
            <span>COMPRENSIA — EL DERECHO A COMPRENDER</span>
            <span className="font-mono text-[#526373]">ignaciosoldado.eu · {audit.id}</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F2D4A]">
            Informe de diagnóstico ({mode === 'executive' ? 'Ejecutivo' : 'Técnico'}) — {audit.pageTitle}
          </h1>
          <div className="text-xs text-[#3D4F60] flex flex-wrap gap-x-4 gap-y-1">
            <span>Origen: {audit.targetUrl}</span>
            <span>Fecha: {new Date(audit.completedAt).toLocaleString('es-ES')}</span>
            <span>Idioma declarado: {audit.documentLanguage ?? 'no declarado'}</span>
            <span>Motor: {audit.environment.engineVersion} ({audit.mode})</span>
          </div>
        </header>

        {/* Executive KPI Summary */}
        <section className="avoid-break grid grid-cols-2 sm:grid-cols-4 gap-3 tabular-nums">
          <div className="p-3.5 rounded-lg border border-[#D5DEE6] bg-[#F8F7F2]">
            <p className="text-[11px] text-[#526373]">Incidencias detectadas</p>
            <p className="font-mono text-2xl font-bold text-[#0F2D4A]">{audit.findings.length}</p>
          </div>
          <div className="p-3.5 rounded-lg border border-[#D5DEE6] bg-[#F8F7F2]">
            <p className="text-[11px] text-[#526373]">Críticas / serias</p>
            <p className="font-mono text-2xl font-bold text-[#991B1B]">{criticalCount}</p>
          </div>
          <div className="p-3.5 rounded-lg border border-[#D5DEE6] bg-[#F8F7F2]">
            <p className="text-[11px] text-[#526373]">Peso transferido</p>
            <p className="font-mono text-2xl font-bold text-[#0F2D4A]">
              {(audit.assets.totalTransferBytes / 1024).toFixed(1)} KB
            </p>
          </div>
          <div className="p-3.5 rounded-lg border border-[#D5DEE6] bg-[#F8F7F2]">
            <p className="text-[11px] text-[#526373]">INFLESZ / Pal. frase</p>
            <p className="font-mono text-base font-bold pt-1 text-[#0F2D4A]">
              {audit.languageSummary.fernandezHuertaScore !== null &&
              audit.languageSummary.fernandezHuertaScore !== undefined
                ? `${audit.languageSummary.fernandezHuertaScore}`
                : `${audit.languageSummary.avgWordsPerSentence} pal.`}
            </p>
          </div>
        </section>

        {/* Viewport Screenshot */}
        {audit.screenshotDataUrl && audit.screenshotDataUrl.startsWith('data:image/') && (
          <section className="avoid-break space-y-2">
            <h2 className="font-display text-lg font-bold text-[#0F2D4A]">
              Captura visual renderizada en el análisis
            </h2>
            <img
              src={audit.screenshotDataUrl}
              alt={`Captura renderizada de ${audit.pageTitle}`}
              className="max-h-72 w-auto rounded-lg border border-[#D5DEE6]"
            />
          </section>
        )}

        {/* 10 Dimensions Matrix */}
        {audit.dimensions && audit.dimensions.length > 0 && (
          <section className="avoid-break space-y-3">
            <h2 className="font-display text-lg font-bold text-[#0F2D4A]">
              1. Matriz de 10 dimensiones de comprensibilidad
            </h2>
            <table className="w-full text-xs text-left border-collapse tabular-nums border border-[#D5DEE6]">
              <thead>
                <tr className="bg-[#EEF1F4] text-[#3D4F60] border-b border-[#D5DEE6]">
                  <th className="p-2.5">Dimensión</th>
                  <th className="p-2.5 text-right">Confirmadas</th>
                  <th className="p-2.5 text-right">Revisión humana</th>
                  <th className="p-2.5 text-right">Bloqueos</th>
                  <th className="p-2.5">Calidad de evidencia</th>
                </tr>
              </thead>
              <tbody>
                {audit.dimensions.map((d) => (
                  <tr key={d.dimension} className="border-b border-[#D5DEE6] last:border-b-0">
                    <td className="p-2.5 font-semibold">{d.label}</td>
                    <td className="p-2.5 text-right font-mono">{d.confirmedBarriers}</td>
                    <td className="p-2.5 text-right font-mono">{d.potentialBarriers}</td>
                    <td className="p-2.5 text-right font-mono font-bold">{d.criticalBlockers}</td>
                    <td className="p-2.5">{d.evidenceQuality}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        {/* Measured CSS Contrast Failures */}
        {audit.renderedTelemetry && audit.renderedTelemetry.contrastFailuresMeasured.length > 0 && (
          <section className="avoid-break space-y-3">
            <h2 className="font-display text-lg font-bold text-[#0F2D4A]">
              2. Pares de contraste CSS medidos por debajo de WCAG 2.2 AA
            </h2>
            <table className="w-full text-xs text-left border-collapse tabular-nums border border-[#D5DEE6]">
              <thead>
                <tr className="bg-[#EEF1F4] text-[#3D4F60] border-b border-[#D5DEE6]">
                  <th className="p-2">Selector</th>
                  <th className="p-2">Muestra cromática</th>
                  <th className="p-2 text-right">Ratio medido</th>
                  <th className="p-2">Alternativa WCAG</th>
                </tr>
              </thead>
              <tbody>
                {audit.renderedTelemetry.contrastFailuresMeasured.slice(0, 10).map((c, idx) => (
                  <tr key={idx} className="border-b border-[#D5DEE6] last:border-b-0">
                    <td className="p-2 font-mono">{c.selector}</td>
                    <td className="p-2">
                      <span
                        aria-hidden="true"
                        className="inline-block w-3 h-3 rounded-sm border border-[#0F2D4A] align-middle mr-1.5"
                        style={{ backgroundColor: c.fgHex }}
                      />
                      <code>{c.fgHex}</code> / <code>{c.bgHex}</code>
                    </td>
                    <td className="p-2 text-right font-mono text-[#991B1B] font-semibold">
                      {c.ratio}:1 (mín. {c.requiredRatio}:1)
                    </td>
                    <td className="p-2 font-mono text-[#166534] font-semibold">{c.suggestedFg}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        {/* Action Roadmap by Responsible Team */}
        <section className="space-y-4">
          <h2 className="font-display text-lg font-bold text-[#0F2D4A]">
            3. Hoja de ruta priorizada por equipo responsable
          </h2>
          {Array.from(roleBuckets.entries()).map(([role, items]) => (
            <div key={role} className="avoid-break rounded-lg border border-[#D5DEE6] p-4 space-y-2">
              <div className="flex items-center justify-between border-b border-[#D5DEE6] pb-1.5">
                <h3 className="font-display text-sm font-bold text-[#0F2D4A]">
                  {ROLE_LABELS[role] || role}
                </h3>
                <span className="font-mono text-xs text-[#526373]">{items.length} acciones</span>
              </div>
              <ul className="space-y-2 text-xs">
                {items.map((f) => (
                  <li key={f.id} className="space-y-0.5">
                    <p className="font-semibold text-[#0F2D4A]">
                      [{f.severity.toUpperCase()}] {f.title} · estado: {f.status}
                    </p>
                    <p className="text-[#3D4F60]">{f.recommendation}</p>
                    {mode === 'technical' && f.selector && (
                      <p className="font-mono text-[11px] text-[#526373]">Selector: {f.selector}</p>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>

        {/* Scope, Index & Non-Certification Notice */}
        <footer className="avoid-break border-t border-[#D5DEE6] pt-4 text-xs text-[#3D4F60] space-y-2">
          <p>
            <strong>Comprensia Index (metodología experimental):</strong> {audit.comprensiaIndex.statusMessage}
          </p>
          <p>
            <strong>Fuera de cobertura automática:</strong> {audit.coverage.notEvaluated.join('; ')}
          </p>
          <p>
            <strong>Alcance contractual:</strong> Diagnóstico técnico y comunicativo delimitado generado por Comprensia ({audit.scopeLabel}). No sustituye pruebas con personas usuarias ni constituye certificación legal o cumplimiento normativo garantizado.
          </p>
        </footer>
      </article>
    </div>
  );
}
