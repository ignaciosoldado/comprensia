import React, { useState } from 'react';
import { calculateComprensiaIndex, calculateTransferScenario } from '../../shared/scoring';
import type { ComprensiaMetric } from '../../shared/types';

export function ImpactPage() {
  const [monthlyViews, setMonthlyViews] = useState(10000);
  const [origKb, setOrigKb] = useState(1480);
  const [imprKb, setImprKb] = useState(142);

  // Interactive evidence-coverage demonstrator for Comprensia Index
  const [envCoverage, setEnvCoverage] = useState(85);
  const [socCoverage, setSocCoverage] = useState(80);
  const [govCoverage, setGovCoverage] = useState(25);

  const scenario = calculateTransferScenario({
    monthlyPageviews: monthlyViews,
    originalTransferBytes: origKb * 1024,
    improvedTransferBytes: imprKb * 1024,
  });

  const demoMetrics: ComprensiaMetric[] = [
    {
      id: 'sim-e',
      dimension: 'E',
      name: 'Eficiencia de transferencia (peso página)',
      description: 'Bytes transferidos por carga',
      value: imprKb,
      unit: 'KB',
      normalizedScore: 88,
      weight: 1,
      evidenceCoverage: envCoverage,
      confidence: 'high',
      source: 'measured',
      methodologyVersion: 'comprensia-index-v1.0-experimental',
    },
    {
      id: 'sim-s',
      dimension: 'S',
      name: 'Accesibilidad y comprensibilidad',
      description: 'Reglas automáticas y revisión editorial',
      value: 0,
      unit: 'barreras',
      normalizedScore: 84,
      weight: 1,
      evidenceCoverage: socCoverage,
      confidence: 'medium',
      source: 'deterministic',
      methodologyVersion: 'comprensia-index-v1.0-experimental',
    },
    {
      id: 'sim-g',
      dimension: 'G',
      name: 'Transparencia comunicativa',
      description: 'Cláusulas, consentimiento y cancelación',
      value: 0,
      unit: 'riesgos',
      normalizedScore: govCoverage >= 40 ? 82 : null,
      weight: 1,
      evidenceCoverage: govCoverage,
      confidence: 'medium',
      source: 'manual',
      methodologyVersion: 'comprensia-index-v1.0-experimental',
    },
  ];

  const indexResult = calculateComprensiaIndex(demoMetrics, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
      <header className="space-y-3 max-w-3xl">
        <p className="text-xs font-semibold text-[var(--interactive)]">
          Comprensia Impact · Sostenibilidad digital, inclusión medible y transparencia
        </p>
        <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">
          Impacto E/S/G basado en evidencia y Comprensia Index
        </h1>
        <p className="text-base text-[var(--text-secondary)]">
          Comprensia no es una agencia de calificación ESG acreditada. El índice es una metodología experimental de apoyo a decisiones (ponderación inicial 20% E · 50% S · 30% G) que nunca rellena datos ausentes con ceros ni oculta bloqueos críticos.
        </p>
      </header>

      {/* Comprensia Index Interactive Missing-Data Demonstrator */}
      <section className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border)] pb-3">
          <div>
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
              Comportamiento del Comprensia Index ante datos incompletos
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Ajusta la cobertura de evidencia por dimensión (umbral mínimo 40%) para comprobar que la falta de pruebas invalida el índice global.
            </p>
          </div>
          <span className="font-mono text-xs text-[var(--text-muted)]">
            {indexResult.methodologyVersion}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-4 rounded-lg border border-[var(--border)] bg-[var(--surface)] space-y-2">
            <p className="text-xs font-semibold text-[var(--text-muted)]">E · Ambiental / Digital (20%)</p>
            <p className="font-mono text-2xl font-bold tabular-nums">
              {indexResult.environmental.score !== null ? `${indexResult.environmental.score}/100` : 'No disponible'}
            </p>
            <label htmlFor="cov-e" className="block text-xs">
              Cobertura de evidencia: {envCoverage}%
            </label>
            <input
              id="cov-e"
              type="range"
              min={0}
              max={100}
              value={envCoverage}
              onChange={(e) => setEnvCoverage(Number(e.target.value))}
              className="w-full"
            />
          </div>

          <div className="p-4 rounded-lg border border-[var(--border)] bg-[var(--surface)] space-y-2">
            <p className="text-xs font-semibold text-[var(--text-muted)]">S · Inclusión social (50%)</p>
            <p className="font-mono text-2xl font-bold tabular-nums">
              {indexResult.social.score !== null ? `${indexResult.social.score}/100` : 'No disponible'}
            </p>
            <label htmlFor="cov-s" className="block text-xs">
              Cobertura de evidencia: {socCoverage}%
            </label>
            <input
              id="cov-s"
              type="range"
              min={0}
              max={100}
              value={socCoverage}
              onChange={(e) => setSocCoverage(Number(e.target.value))}
              className="w-full"
            />
          </div>

          <div className="p-4 rounded-lg border border-[var(--border)] bg-[var(--surface)] space-y-2">
            <p className="text-xs font-semibold text-[var(--text-muted)]">G · Gobernanza comunicativa (30%)</p>
            <p className="font-mono text-2xl font-bold tabular-nums">
              {indexResult.governance.score !== null ? `${indexResult.governance.score}/100` : 'No disponible'}
            </p>
            <label htmlFor="cov-g" className="block text-xs">
              Cobertura de evidencia: {govCoverage}%
            </label>
            <input
              id="cov-g"
              type="range"
              min={0}
              max={100}
              value={govCoverage}
              onChange={(e) => setGovCoverage(Number(e.target.value))}
              className="w-full"
            />
          </div>
        </div>

        <div className="p-4 rounded-lg border border-[var(--border)] bg-[var(--surface)] flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs text-[var(--text-muted)]">Resultado global</p>
            <p className="font-display text-lg font-bold text-[var(--text-primary)]">
              {indexResult.statusMessage}
            </p>
          </div>
          <p className="font-mono text-sm text-[var(--text-secondary)] tabular-nums">
            Cobertura agregada: {indexResult.overallCoverage}%
          </p>
        </div>
      </section>

      {/* Environmental Transfer Savings Calculator */}
      <section className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 space-y-6">
        <div className="space-y-1 border-b border-[var(--border)] pb-3">
          <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
            Simulador de ahorro de transferencia de datos (Dimensión E)
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Referencia técnica: W3C Web Sustainability Guidelines (WSG, publicado como W3C Group Note Draft — no es norma legal vinculante). No convertimos bytes a CO₂ ni a «árboles» sin factores energéticos verificados.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <div>
            <label htmlFor="imp-views" className="block font-semibold mb-1">
              Visitas mensuales estimadas
            </label>
            <input
              id="imp-views"
              type="number"
              min={0}
              value={monthlyViews}
              onChange={(e) => setMonthlyViews(Number(e.target.value) || 0)}
              className="w-full min-h-10 px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] font-mono tabular-nums"
            />
          </div>
          <div>
            <label htmlFor="imp-orig" className="block font-semibold mb-1">
              Peso original por visita (KB)
            </label>
            <input
              id="imp-orig"
              type="number"
              min={0}
              value={origKb}
              onChange={(e) => setOrigKb(Number(e.target.value) || 0)}
              className="w-full min-h-10 px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] font-mono tabular-nums"
            />
          </div>
          <div>
            <label htmlFor="imp-new" className="block font-semibold mb-1">
              Peso tras optimización (KB)
            </label>
            <input
              id="imp-new"
              type="number"
              min={0}
              value={imprKb}
              onChange={(e) => setImprKb(Number(e.target.value) || 0)}
              className="w-full min-h-10 px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] font-mono tabular-nums"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 tabular-nums">
          <div className="p-4 rounded-lg bg-[var(--surface)] border border-[var(--border)]">
            <p className="text-xs text-[var(--text-muted)]">Ahorro por visita</p>
            <p className="font-mono text-2xl font-bold">
              {(scenario.transferSavedPerVisitBytes / 1024).toFixed(0)} KB ({scenario.percentReduction}%)
            </p>
          </div>
          <div className="p-4 rounded-lg bg-[var(--surface)] border border-[var(--border)]">
            <p className="text-xs text-[var(--text-muted)]">Ahorro mensual estimado</p>
            <p className="font-mono text-2xl font-bold">
              {(scenario.monthlyTransferSavedBytes / (1024 * 1024 * 1024)).toFixed(2)} GB/mes
            </p>
          </div>
          <div className="p-4 rounded-lg bg-[var(--surface)] border border-[var(--border)]">
            <p className="text-xs text-[var(--text-muted)]">Ahorro anual estimado</p>
            <p className="font-mono text-2xl font-bold">
              {(scenario.annualTransferSavedBytes / (1024 * 1024 * 1024)).toFixed(2)} GB/año
            </p>
          </div>
        </div>

        <ul className="list-disc pl-5 text-xs text-[var(--text-muted)] space-y-1">
          {scenario.assumptions.map((a, i) => (
            <li key={i}>{a}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}
