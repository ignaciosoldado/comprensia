import React from 'react';
import { Calendar, MapPin, Users } from 'lucide-react';
import { EOI_DEMODAY_INFO, MEMORIA_5_SUMMARY } from '../../shared/businessPlanData';
import type { AppRoute } from '../components/Layout';

interface DemoDayPageProps {
  navigate: (to: AppRoute) => void;
}

export function DemoDayPage({ navigate }: DemoDayPageProps) {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
      <header className="space-y-4 max-w-4xl">
        <p className="text-xs font-semibold text-[var(--interactive)]">
          Plan de empresa y evento · {EOI_DEMODAY_INFO.promoterSite}
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[var(--text-primary)]">
          {EOI_DEMODAY_INFO.eventTitle}
        </h1>
        <div className="flex flex-wrap gap-6 text-sm text-[var(--text-secondary)]">
          <span className="inline-flex items-center gap-1.5">
            <Calendar size={16} aria-hidden="true" />
            {EOI_DEMODAY_INFO.dateLabel}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <MapPin size={16} aria-hidden="true" />
            {EOI_DEMODAY_INFO.venue}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Users size={16} aria-hidden="true" />
            {EOI_DEMODAY_INFO.startupsCount} startups participantes
          </span>
        </div>
        <p className="text-base text-[var(--text-secondary)]">
          {EOI_DEMODAY_INFO.votingInfo} Esta página integra el resumen factual de la <strong>Memoria Empresarial Integral 5.0</strong> de Comprensia preparada por <strong>{MEMORIA_5_SUMMARY.promoter}</strong> para su publicación en <strong>{EOI_DEMODAY_INFO.promoterSite}</strong>.
        </p>
        <div className="flex flex-wrap gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate('/demo')}
            className="px-5 py-2.5 rounded-lg bg-[var(--interactive)] text-white text-sm font-semibold hover:bg-[var(--interactive-hover)] cursor-pointer"
          >
            Lanzar demostración en vivo (60s)
          </button>
          <button
            type="button"
            onClick={() => navigate('/evidence')}
            className="px-5 py-2.5 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] text-sm font-semibold text-[var(--text-primary)] hover:border-[var(--interactive)] cursor-pointer"
          >
            Ver registro de evidencias
          </button>
        </div>
      </header>

      {/* Memoria 5.0 Executive Summary & Rigor Rules */}
      <section className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border)] pb-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
              Resumen del Plan de Empresa — {MEMORIA_5_SUMMARY.brand}
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              {MEMORIA_5_SUMMARY.documentDate} · Estado actual: {MEMORIA_5_SUMMARY.stage}
            </p>
          </div>
        </div>

        <p className="text-base text-[var(--text-secondary)] max-w-4xl">
          {MEMORIA_5_SUMMARY.valueProposition}
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <div className="p-4 rounded-lg border border-[var(--border)] bg-[var(--surface)] space-y-1">
            <p className="text-xs font-semibold text-[var(--text-muted)]">Mercado de entrada</p>
            <p className="font-semibold text-[var(--text-primary)]">
              Asociaciones, fundaciones, CEE y empresas de inserción (Málaga y Andalucía)
            </p>
            <p className="text-xs text-[var(--text-secondary)]">
              Foco en páginas que explican servicios, requisitos, citas, ayudas y trámites en español.
            </p>
          </div>

          <div className="p-4 rounded-lg border border-[var(--border)] bg-[var(--surface)] space-y-1">
            <p className="text-xs font-semibold text-[var(--text-muted)]">Objetivo a 90 días</p>
            <p className="font-mono font-semibold text-[var(--text-primary)] tabular-nums">
              30 contactos → 10 conversaciones → hasta 5 pilotos → 3 encargos pagados
            </p>
            <p className="text-xs text-[var(--text-secondary)]">
              Techo de gasto previo al evento: {MEMORIA_5_SUMMARY.goal90Days.preEventBudgetCapEur} € (dominio máx. {MEMORIA_5_SUMMARY.goal90Days.domainRenewalCapEur} €/año).
            </p>
          </div>

          <div className="p-4 rounded-lg border border-[var(--border)] bg-[var(--surface)] space-y-1">
            <p className="text-xs font-semibold text-[var(--text-muted)]">Alcance contractual</p>
            <p className="font-semibold text-[var(--text-primary)]">
              Diagnóstico delimitado y criterios priorizados
            </p>
            <p className="text-xs text-[var(--text-secondary)]">
              No incluye programación, reparación web, auditoría integral, asesoría jurídica ni certificación de conformidad.
            </p>
          </div>
        </div>
      </section>

      {/* Financial Scenarios 2027 */}
      <section className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 sm:p-8 space-y-4">
        <div className="space-y-1">
          <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
            Escenarios anuales hipotéticos 2027 (sin IVA · no son ventas comprometidas)
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            Basado en tarifas de prueba de 49 € (1 página, 75 min, 2 € variable) y 149 € (3 páginas, 210 min, 5 € variable) imputando el tiempo del promotor a 20 €/h.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse tabular-nums">
            <thead>
              <tr className="border-b border-[var(--border)] text-xs text-[var(--text-muted)]">
                <th className="py-2.5 pr-4">Escenario</th>
                <th className="py-2.5 px-4 text-right">Básicos (49 €)</th>
                <th className="py-2.5 px-4 text-right">Ampliados (149 €)</th>
                <th className="py-2.5 px-4 text-right">Ingresos</th>
                <th className="py-2.5 px-4 text-right">Resultado tras 300 € incr.</th>
                <th className="py-2.5 pl-4 text-right">Resultado tras 4.200 € fijos</th>
              </tr>
            </thead>
            <tbody>
              {MEMORIA_5_SUMMARY.scenarios2027.map((row) => (
                <tr key={row.name} className="border-b border-[var(--border)] last:border-b-0">
                  <td className="py-3 pr-4 font-semibold">{row.name}</td>
                  <td className="py-3 px-4 text-right font-mono">{row.basicOrders}</td>
                  <td className="py-3 px-4 text-right font-mono">{row.extendedOrders}</td>
                  <td className="py-3 px-4 text-right font-mono">{row.revenueEur} €</td>
                  <td className="py-3 px-4 text-right font-mono">{row.incrementalResultEur} €</td>
                  <td className="py-3 pl-4 text-right font-mono">{row.fullFixedResultEur} €</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 11 Prospects Pipeline (Clearly Separated from Customers) */}
      <section className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 sm:p-8 space-y-4">
        <div className="space-y-1">
          <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
            Registro de prospección inicial en Málaga (11 organizaciones identificadas)
          </h2>
          <p className="text-xs text-[var(--warning)] font-semibold">
            Regla de rigor: ningún contacto listado equivale a cliente, piloto aceptado ni aval. Existen 11 borradores preparados y 0 envíos comerciales realizados hasta validación y permiso LSSI.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--border)] text-xs text-[var(--text-muted)]">
                <th className="py-2.5 pr-4">Organización</th>
                <th className="py-2.5 px-4">Segmento</th>
                <th className="py-2.5 px-4">Tarea candidata</th>
                <th className="py-2.5 pl-4">Estado actual</th>
              </tr>
            </thead>
            <tbody>
              {MEMORIA_5_SUMMARY.prospects.map((p) => (
                <tr key={p.name} className="border-b border-[var(--border)] last:border-b-0">
                  <td className="py-2.5 pr-4 font-semibold text-[var(--text-primary)]">{p.name}</td>
                  <td className="py-2.5 px-4 text-[var(--text-secondary)]">{p.segment}</td>
                  <td className="py-2.5 px-4 text-[var(--text-secondary)]">{p.candidateTask}</td>
                  <td className="py-2.5 pl-4 text-xs text-[var(--text-muted)]">{p.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* EOI Málaga Event Agenda */}
      <section className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 sm:p-8 space-y-6">
        <div className="space-y-1 border-b border-[var(--border)] pb-3">
          <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
            Agenda oficial del evento — Polo Digital Málaga
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            {EOI_DEMODAY_INFO.dateLabel} · {EOI_DEMODAY_INFO.venue}
          </p>
        </div>

        <ol className="space-y-4">
          {EOI_DEMODAY_INFO.agenda.map((slot) => (
            <li
              key={slot.time + slot.title}
              className="grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-6 pb-4 border-b border-[var(--border)] last:border-b-0"
            >
              <span className="sm:col-span-2 font-mono text-sm font-semibold text-[var(--interactive)] tabular-nums">
                {slot.time}
              </span>
              <div className="sm:col-span-10 space-y-2">
                <p className="font-semibold text-[var(--text-primary)]">{slot.title}</p>
                {slot.startups && (
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-[var(--text-secondary)] list-disc pl-5">
                    {slot.startups.map((st) => (
                      <li key={st}>{st}</li>
                    ))}
                  </ul>
                )}
              </div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
