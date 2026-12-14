import React, { useEffect, useState } from 'react';
import { Maximize2, Minimize2, RotateCcw } from 'lucide-react';
import { DEMO_FIXTURES } from '../../shared/demoFixtures';
import type { AppRoute } from '../components/Layout';

interface DemoPageProps {
  navigate: (to: AppRoute) => void;
}

type DemoStage = 'original' | 'analysed' | 'transformed';

export function DemoPage({ navigate }: DemoPageProps) {
  const [fixtureKey, setFixtureKey] = useState<'fictional-org' | 'cp-demo-001'>('fictional-org');
  const [stage, setStage] = useState<DemoStage>('original');
  const [isFullscreen, setIsFullscreen] = useState(false);

  const fixture = DEMO_FIXTURES[fixtureKey];
  const isTransformed = stage === 'transformed';
  const activeAudit = isTransformed ? fixture.after.audit : fixture.before.audit;

  const resetDemo = () => {
    setStage('original');
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === '1') setStage('original');
      if (e.key === '2') setStage('analysed');
      if (e.key === '3') setStage('transformed');
      if (e.key.toLowerCase() === 'r') resetDemo();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const toggleFullscreen = async () => {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      await document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const bytesSavedPct = (
    ((fixture.before.transferBytes - fixture.after.transferBytes) /
      fixture.before.transferBytes) *
    100
  ).toFixed(1);

  return (
    <div className="min-h-screen bg-[var(--surface)] text-[var(--text-primary)] p-4 sm:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Minimal Presentation Header */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border)] pb-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-[var(--interactive)]">
              Modo Demo Day (60 segundos) · {fixture.before.audit.environment.stateLabel}
            </p>
            <h1 className="font-display text-2xl font-bold text-[var(--text-primary)]">
              Comprensia — {fixture.organisationName}
            </h1>
            <p className="text-xs text-[var(--text-muted)]">{fixture.disclaimer}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Seleccionar escenario de demostración"
              value={fixtureKey}
              onChange={(e) => {
                setFixtureKey(e.target.value as 'fictional-org' | 'cp-demo-001');
                setStage('original');
              }}
              className="min-h-10 px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] text-sm"
            >
              <option value="fictional-org">Organización Demo — Ficticia</option>
              <option value="cp-demo-001">Caso Sintético CP-DEMO-001</option>
            </select>

            <button
              type="button"
              onClick={resetDemo}
              className="inline-flex items-center gap-1.5 min-h-10 px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] text-sm font-medium hover:border-[var(--interactive)] cursor-pointer whitespace-nowrap"
            >
              <RotateCcw size={16} aria-hidden="true" />
              Restablecer demo
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
              className="inline-flex items-center gap-1.5 min-h-10 px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] text-sm font-medium cursor-pointer"
            >
              {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
            </button>

            <button
              type="button"
              onClick={() => navigate('/')}
              className="min-h-10 px-3 py-1.5 rounded-lg text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] underline cursor-pointer whitespace-nowrap"
            >
              Salir a la web
            </button>
          </div>
        </header>

        {/* Sequence Progress Stepper */}
        <div
          role="tablist"
          aria-label="Secuencia de demostración"
          className="grid grid-cols-1 sm:grid-cols-3 gap-3"
        >
          <button
            type="button"
            role="tab"
            aria-selected={stage === 'original'}
            onClick={() => setStage('original')}
            className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
              stage === 'original'
                ? 'border-[var(--interactive)] bg-[var(--surface-elevated)] font-semibold'
                : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)]'
            }`}
          >
            <span className="text-xs text-[var(--text-muted)] block">Paso 1 (tecla 1)</span>
            <span>A · Página original con barreras</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={stage === 'analysed'}
            onClick={() => setStage('analysed')}
            className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
              stage === 'analysed'
                ? 'border-[var(--interactive)] bg-[var(--surface-elevated)] font-semibold'
                : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)]'
            }`}
          >
            <span className="text-xs text-[var(--text-muted)] block">Paso 2 (tecla 2)</span>
            <span>B/C · Diagnóstico determinista</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={stage === 'transformed'}
            onClick={() => setStage('transformed')}
            className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
              stage === 'transformed'
                ? 'border-[var(--interactive)] bg-[var(--surface-elevated)] font-semibold'
                : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)]'
            }`}
          >
            <span className="text-xs text-[var(--text-muted)] block">Paso 3 (tecla 3)</span>
            <span>D/E · Transformación y antes/después</span>
          </button>
        </div>

        {/* Main Presentation Canvas */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Simulated Target Page */}
          <section
            aria-label="Vista previa de la página evaluada"
            className="lg:col-span-7 rounded-xl border border-[var(--border)] overflow-hidden"
            style={{
              backgroundColor: isTransformed
                ? fixture.after.contrastColors.bg
                : fixture.before.contrastColors.bg,
              color: isTransformed
                ? fixture.after.contrastColors.fg
                : fixture.before.contrastColors.fg,
            }}
          >
            <div className="px-5 py-3 border-b border-black/10 flex items-center justify-between text-xs font-mono">
              <span>
                {isTransformed ? 'Versión propuesta (lenguaje claro + contraste)' : 'Página original (fixture ficticio)'}
              </span>
              <span className="tabular-nums">
                Contraste: {isTransformed ? `${fixture.after.contrastColors.ratio}:1` : `${fixture.before.contrastColors.ratio}:1`} · {(
                  (isTransformed ? fixture.after.transferBytes : fixture.before.transferBytes) / 1024
                ).toFixed(0)} KB
              </span>
            </div>

            <div className="p-6 sm:p-8 space-y-5">
              {!isTransformed && fixture.before.hasContinuousAnimation && (
                <div className="text-xs px-3 py-1.5 rounded border border-current/25 inline-block animate-bounce">
                  Aviso parpadeante continuo (barrera cognitiva)
                </div>
              )}

              <h2
                className="font-display font-bold"
                style={{ fontSize: isTransformed ? '1.75rem' : '1.35rem' }}
              >
                {isTransformed ? fixture.after.heading : fixture.before.heading}
              </h2>

              <h3 className="font-semibold text-base">
                {isTransformed ? fixture.after.subHeading : fixture.before.subHeading}
              </h3>

              <p
                style={{
                  fontSize: `${isTransformed ? fixture.after.fontSizePx : fixture.before.fontSizePx}px`,
                  lineHeight: isTransformed ? 1.65 : 1.3,
                }}
              >
                {isTransformed ? fixture.after.heroParagraph : fixture.before.heroParagraph}
              </p>

              <div className="rounded-lg border border-current/20 p-4 space-y-3">
                {isTransformed ? (
                  <label htmlFor="demo-target-input" className="block text-sm font-semibold">
                    {fixture.after.formLabel}
                  </label>
                ) : (
                  <span className="sr-only">Campo sin etiqueta visible</span>
                )}
                <input
                  id="demo-target-input"
                  type="text"
                  readOnly
                  value=""
                  placeholder={isTransformed ? 'ejemplo@entidad.org' : fixture.before.formPlaceholder}
                  aria-label={isTransformed ? fixture.after.formLabel : undefined}
                  className="w-full px-3 py-2 rounded border border-current/30 bg-white/80 text-slate-900 text-sm"
                />
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="underline font-semibold text-sm">
                    {isTransformed ? fixture.after.actionLinkText : fixture.before.actionLinkText}
                  </span>
                  <span className="text-xs">
                    {isTransformed
                      ? `Imagen con texto alternativo: «${fixture.after.imageAlt}»`
                      : 'Imagen decorativa pesada sin atributo alt (1.480 KB)'}
                  </span>
                </div>
              </div>

              <div className="pt-2 border-t border-current/15 text-xs">
                <strong>Condiciones y baja:</strong>{' '}
                {isTransformed ? fixture.after.cancellationClause : fixture.before.cancellationClause}
              </div>

              <div className="pt-2 flex flex-wrap gap-3">
                {stage === 'original' && (
                  <button
                    type="button"
                    onClick={() => setStage('analysed')}
                    className="px-5 py-2.5 rounded-lg bg-[#167D73] text-white font-semibold text-sm cursor-pointer"
                  >
                    Analizar ahora
                  </button>
                )}
                {stage === 'analysed' && (
                  <button
                    type="button"
                    onClick={() => setStage('transformed')}
                    className="px-5 py-2.5 rounded-lg bg-[#167D73] text-white font-semibold text-sm cursor-pointer"
                  >
                    Transformar página
                  </button>
                )}
              </div>
            </div>
          </section>

          {/* Diagnosis & Measured Before/After Panel */}
          <aside className="lg:col-span-5 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                {stage === 'original' && 'Listo para diagnosticar'}
                {stage === 'analysed' && `Diagnóstico (${activeAudit.findings.length} hallazgos)`}
                {stage === 'transformed' && 'Resultado medido (Antes / Después)'}
              </h2>
              <span className="text-xs font-mono text-[var(--text-muted)]">
                {activeAudit.environment.stateLabel}
              </span>
            </div>

            {stage === 'original' && (
              <p className="text-sm text-[var(--text-secondary)]">
                Esta página ficticia contiene barreras reales de contraste, formulario sin etiqueta, jerga administrativa, peso excesivo y cláusula opaca de baja. Pulsa «Analizar ahora» para ejecutar el diagnóstico determinista local.
              </p>
            )}

            {stage === 'analysed' && (
              <ul className="space-y-3 text-sm">
                {fixture.before.audit.findings.map((f) => (
                  <li key={f.id} className="pb-3 border-b border-[var(--border)] last:border-b-0 space-y-1">
                    <p className="text-xs font-mono text-[var(--text-muted)]">
                      {f.category.toUpperCase()} · {f.severity.toUpperCase()} · {f.classification}
                    </p>
                    <p className="font-semibold text-[var(--text-primary)]">{f.title}</p>
                    <p className="text-xs text-[var(--text-secondary)]">{f.recommendation}</p>
                  </li>
                ))}
              </ul>
            )}

            {stage === 'transformed' && (
              <div className="space-y-5">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[var(--border)] text-xs text-[var(--text-muted)]">
                        <th className="py-2 pr-2">Indicador medido</th>
                        <th className="py-2 px-2 text-right">Antes</th>
                        <th className="py-2 pl-2 text-right">Después</th>
                      </tr>
                    </thead>
                    <tbody className="tabular-nums">
                      <tr className="border-b border-[var(--border)]">
                        <td className="py-2 pr-2">Contraste principal</td>
                        <td className="py-2 px-2 text-right font-mono">{fixture.before.contrastColors.ratio}:1</td>
                        <td className="py-2 pl-2 text-right font-mono font-semibold text-[var(--interactive)]">{fixture.after.contrastColors.ratio}:1</td>
                      </tr>
                      <tr className="border-b border-[var(--border)]">
                        <td className="py-2 pr-2">Tamaño de cuerpo</td>
                        <td className="py-2 px-2 text-right font-mono">{fixture.before.fontSizePx} px</td>
                        <td className="py-2 pl-2 text-right font-mono font-semibold text-[var(--interactive)]">{fixture.after.fontSizePx} px</td>
                      </tr>
                      <tr className="border-b border-[var(--border)]">
                        <td className="py-2 pr-2">Transferencia (E)</td>
                        <td className="py-2 px-2 text-right font-mono">{(fixture.before.transferBytes / 1024).toFixed(0)} KB</td>
                        <td className="py-2 pl-2 text-right font-mono font-semibold text-[var(--interactive)]">{(fixture.after.transferBytes / 1024).toFixed(0)} KB (−{bytesSavedPct}%)</td>
                      </tr>
                      <tr className="border-b border-[var(--border)]">
                        <td className="py-2 pr-2">Barreras automáticas (S)</td>
                        <td className="py-2 px-2 text-right font-mono">{fixture.before.audit.findings.length}</td>
                        <td className="py-2 pl-2 text-right font-mono font-semibold text-[var(--interactive)]">0 automáticas</td>
                      </tr>
                      <tr>
                        <td className="py-2 pr-2">Índice experimental</td>
                        <td className="py-2 px-2 text-right font-mono">{fixture.before.audit.comprensiaIndex.overall ?? 'N/D'}</td>
                        <td className="py-2 pl-2 text-right font-mono font-semibold text-[var(--interactive)]">{fixture.after.audit.comprensiaIndex.overall ?? 'N/D'}/100</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <p className="text-xs text-[var(--text-muted)]">
                  Nota de rigor: el resultado transformado exige revisión humana final del titular y validación con personas usuarias. No equivale a certificación legal.
                </p>

                <div className="rounded-xl bg-[#0F2D4A] text-white p-6 space-y-2">
                  <p className="font-display text-xl font-bold">Comprensia</p>
                  <p className="text-sm font-semibold text-[#5EEAD4]">El derecho a comprender</p>
                  <p className="text-base pt-2">
                    Una web más accesible.<br />
                    Una comunicación más clara.<br />
                    Una organización más responsable.
                  </p>
                  <p className="text-xs text-slate-300 pt-1">
                    A more accessible web. Clearer communication. A more responsible organisation.
                  </p>
                </div>
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}
