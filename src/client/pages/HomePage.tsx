import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Cloud,
  FileText,
  Globe,
  Printer,
  ShieldCheck,
  Sliders,
} from 'lucide-react';
import heroStudioPhoto from '../../assets/images/hero_comprensia_studio_1797279514413.jpg';
import { EOI_DEMODAY_INFO, MEMORIA_5_SUMMARY } from '../../shared/businessPlanData';
import type { AppRoute } from '../components/Layout';
import { useI18n } from '../i18n/I18nContext';
import { normalizeAuditUrlInput } from '../utils/http';

interface HomePageProps {
  navigate: (to: AppRoute, query?: string) => void;
}

const PROOF_COMPARISON = {
  before: {
    label: 'Antes · Comunicación habitual',
    excerpt:
      '«La cumplimentación de la presente solicitud estará supeditada a la acreditación fehaciente de los requisitos estipulados en la normativa de aplicación antes del 04/05/2026.»',
    wordsPerSentence: '24 pal./frase',
    inflesz: '41 · Algo difícil',
    contrastRatio: '2.85:1 (#999999 / #FFFFFF · No cumple AA)',
    previewBg: '#FFFFFF',
    previewFg: '#999999',
    note: 'Frase subordinada pasiva, fecha numérica ambigua (4 de mayo vs. 5 de abril) y bajo contraste de lectura.',
  },
  after: {
    label: 'Después · Propuesta Comprensia',
    excerpt:
      '«Para enviar tu solicitud, adjunta los documentos que demuestren que cumples los requisitos antes del 4 de mayo de 2026.»',
    wordsPerSentence: '19 pal./frase · voz directa',
    inflesz: '69 · Normal (claro)',
    contrastRatio: '11.8:1 (#0F2D4A / #F8F7F2 · Cumple AAA)',
    previewBg: '#F8F7F2',
    previewFg: '#0F2D4A',
    note: 'Conserva la fecha exacta y la condición legal como invariantes mientras elimina tecnicismos innecesarios y asegura contraste alto.',
  },
} as const;

export function HomePage({ navigate }: HomePageProps) {
  const { t } = useI18n();
  const [quickUrl, setQuickUrl] = useState('');
  const [imgFailed, setImgFailed] = useState(false);
  const [proofView, setProofView] = useState<'before' | 'after'>('before');

  const handleQuickAudit = (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = normalizeAuditUrlInput(quickUrl);
    if (normalized) {
      navigate('/audit', `?url=${encodeURIComponent(normalized)}`);
    } else {
      navigate('/audit');
    }
  };

  const activeProof = PROOF_COMPARISON[proofView];

  return (
    <div className="space-y-20 pb-14">
      {/* Asymmetric Hero Section — EOI Málaga Demo Day & ignaciosoldado.eu */}
      <section className="border-b border-[var(--border)] bg-[var(--surface-elevated)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-[var(--interactive)]">
                <span>Comprensia · {t.brandTaglineCanonical}</span>
                <span aria-hidden="true" className="text-[var(--text-muted)]">·</span>
                <span className="font-mono text-[var(--text-secondary)]">
                  {EOI_DEMODAY_INFO.promoterSite}
                </span>
              </div>

              <h1
                className="font-display font-bold tracking-tight text-[var(--text-primary)] leading-[1.1]"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)' }}
              >
                {t.heroTitle}
              </h1>

              <p className="text-lg text-[var(--text-secondary)] max-w-2xl leading-relaxed">
                {t.heroSubtitle}
              </p>

              <p className="text-sm text-[var(--text-muted)] max-w-2xl">
                {t.heroDifferentiator}
              </p>
            </div>

            <div className="space-y-4 pt-1">
              <form
                onSubmit={handleQuickAudit}
                className="flex flex-col sm:flex-row gap-3 max-w-2xl"
                aria-label={t.heroUrlAriaLabel}
              >
                <label htmlFor="hero-url-input" className="sr-only">
                  {t.heroUrlLabel}
                </label>
                <input
                  id="hero-url-input"
                  type="text"
                  inputMode="url"
                  value={quickUrl}
                  onChange={(e) => setQuickUrl(e.target.value)}
                  placeholder="https://tu-organizacion.org/servicio"
                  className="flex-1 min-h-12 px-4 py-2.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 min-h-12 px-6 py-2.5 rounded-lg font-semibold bg-[var(--interactive)] text-white hover:bg-[var(--interactive-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {t.ctaAnalyse}
                  <ArrowRight size={18} aria-hidden="true" />
                </button>
              </form>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[var(--text-secondary)]">
                <button
                  type="button"
                  onClick={() => navigate('/language')}
                  className="font-semibold text-[var(--text-primary)] underline underline-offset-4 hover:text-[var(--interactive)] cursor-pointer"
                >
                  Subir PDF o TXT en Lenguaje Claro
                </button>
                <span aria-hidden="true" className="hidden sm:inline">·</span>
                <button
                  type="button"
                  onClick={() => navigate('/report', '?id=demo-fixture-before')}
                  className="inline-flex items-center gap-1.5 font-medium hover:text-[var(--text-primary)] underline underline-offset-4 cursor-pointer"
                >
                  <Printer size={14} aria-hidden="true" />
                  Ejemplo de informe PDF
                </button>
                <span aria-hidden="true" className="hidden sm:inline">·</span>
                <button
                  type="button"
                  onClick={() => navigate('/demo')}
                  className="font-medium hover:text-[var(--text-primary)] underline underline-offset-4 cursor-pointer"
                >
                  {t.ctaDemo}
                </button>
              </div>
              <p className="text-xs text-[var(--text-muted)]">{t.heroNoSignupNote}</p>
            </div>
          </div>

          {/* Right column: Studio Photography + Factual EOI Málaga Demo Day Anchor */}
          <div className="lg:col-span-5 flex flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
            <div className="relative h-52 sm:h-56 bg-[#0F2D4A] overflow-hidden border-b border-[var(--border)]">
              {!imgFailed ? (
                <img
                  src={heroStudioPhoto}
                  alt="Mesa de trabajo arquitectónica en Málaga revisando un informe impreso y una auditoría de accesibilidad digital"
                  onError={() => setImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col justify-end p-6 text-white bg-[#0F2D4A]">
                  <p className="font-mono text-xs text-[#5EEAD4]">COMPRENSIA STUDIO · MÁLAGA</p>
                  <p className="font-display text-lg font-bold">
                    Diagnóstico técnico + Lenguaje Claro + Revisión humana
                  </p>
                </div>
              )}
            </div>

            <div className="p-6 space-y-5 flex-1 flex flex-col justify-between">
              <div className="space-y-2.5">
                <p className="text-xs font-semibold text-[var(--interactive)]">
                  {t.demoDayEyebrow} · {EOI_DEMODAY_INFO.promoterSite}
                </p>
                <h2 className="font-display text-lg font-bold text-[var(--text-primary)] leading-snug">
                  {EOI_DEMODAY_INFO.eventTitle}
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  {EOI_DEMODAY_INFO.dateLabel} · {EOI_DEMODAY_INFO.venue}
                </p>
                <p className="text-xs text-[var(--text-secondary)]">
                  {t.demoDayDescPrefix} <strong>{MEMORIA_5_SUMMARY.promoter}</strong> {t.demoDayDescSuffix}
                </p>
              </div>

              <div className="border-t border-[var(--border)] pt-4 space-y-1.5">
                <p className="text-[11px] font-semibold text-[var(--text-muted)]">
                  {t.demoDayLawEyebrow}
                </p>
                <p className="text-xs font-semibold text-[var(--text-primary)]">
                  {t.demoDayLawTitle}
                </p>
                <p className="text-[11px] text-[var(--text-muted)]">
                  {t.demoDayLawDisclaimer}
                </p>
              </div>

              <div className="flex flex-wrap gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => navigate('/demoday')}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--interactive)] cursor-pointer whitespace-nowrap"
                >
                  {t.demoDayBtnPlan}
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/pilot')}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0F2D4A] text-white text-xs font-semibold hover:opacity-95 cursor-pointer whitespace-nowrap"
                >
                  {t.ctaPilot}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Proof Switcher: Antes vs. Después (Contraste real + Legibilidad INFLESZ) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-semibold text-[var(--interactive)]">
              Demostración verificable · Ejemplo de fixture controlado
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
              Qué cambia entre una web publicada y una web comprensible
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Comparar ejemplo antes y después"
            className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] p-1 self-start"
          >
            <button
              type="button"
              role="tab"
              aria-selected={proofView === 'before'}
              onClick={() => setProofView('before')}
              className={`px-4 py-2 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                proofView === 'before'
                  ? 'bg-[#0F2D4A] text-white'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Antes (barreras)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={proofView === 'after'}
              onClick={() => setProofView('after')}
              className={`px-4 py-2 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                proofView === 'after'
                  ? 'bg-[var(--interactive)] text-white'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Después (claro + AA/AAA)
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 space-y-4">
            <p className="text-xs font-mono font-semibold text-[var(--text-muted)]">
              {activeProof.label}
            </p>
            <div
              className="rounded-lg border border-[#D5DEE6] p-5 text-base leading-relaxed font-medium"
              style={{
                backgroundColor: activeProof.previewBg,
                color: activeProof.previewFg,
              }}
            >
              {activeProof.excerpt}
            </div>
            <p className="text-xs text-[var(--text-secondary)]">{activeProof.note}</p>
          </div>

          <div className="lg:col-span-5 space-y-3 border-t lg:border-t-0 lg:border-l border-[var(--border)] pt-5 lg:pt-0 lg:pl-6 tabular-nums text-xs">
            <div className="p-3 rounded-lg bg-[var(--surface)] border border-[var(--border)] flex items-center justify-between gap-3">
              <span className="text-[var(--text-muted)]">Índice INFLESZ</span>
              <span className="font-mono font-bold text-[var(--text-primary)]">{activeProof.inflesz}</span>
            </div>
            <div className="p-3 rounded-lg bg-[var(--surface)] border border-[var(--border)] flex items-center justify-between gap-3">
              <span className="text-[var(--text-muted)]">Densidad sintáctica</span>
              <span className="font-mono font-bold text-[var(--text-primary)]">{activeProof.wordsPerSentence}</span>
            </div>
            <div className="p-3 rounded-lg bg-[var(--surface)] border border-[var(--border)] flex items-center justify-between gap-3">
              <span className="text-[var(--text-muted)]">Contraste WCAG</span>
              <span className="font-mono font-bold text-[var(--text-primary)] text-right">{activeProof.contrastRatio}</span>
            </div>
            <div className="pt-1 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => navigate('/language')}
                className="font-semibold text-[var(--interactive)] hover:underline cursor-pointer"
              >
                Probar con tu propio texto o PDF →
              </button>
              <button
                type="button"
                onClick={() => navigate('/projects')}
                className="font-semibold text-[var(--text-primary)] hover:underline cursor-pointer"
              >
                Ver comparador completo →
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Asymmetric Capabilities Bento Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="max-w-3xl space-y-3">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
            {t.problemTitle}
          </h2>
          <p className="text-base text-[var(--text-secondary)]">
            {t.problemDesc}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          <article className="md:col-span-7 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 space-y-3 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                <span className="font-mono">01. Comprensia Audit + PDF A4</span>
                <Globe size={18} aria-hidden="true" />
              </div>
              <h3 className="font-display text-xl font-bold text-[var(--text-primary)]">
                {t.card1Title}
              </h3>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                {t.card1Desc} Incluye exportación ejecutiva y técnica imprimible en formato A4 PDF con captura renderizada, matriz de 10 dimensiones y hoja de ruta por equipos.
              </p>
            </div>
            <div className="flex flex-wrap gap-4 pt-2">
              <button
                type="button"
                onClick={() => navigate('/audit')}
                className="text-sm font-semibold text-[var(--interactive)] hover:underline cursor-pointer"
              >
                {t.card1Cta}
              </button>
              <button
                type="button"
                onClick={() => navigate('/report', '?id=demo-fixture-before')}
                className="text-sm font-semibold text-[var(--text-primary)] hover:underline cursor-pointer"
              >
                Abrir informe imprimible
              </button>
            </div>
          </article>

          <article className="md:col-span-5 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 space-y-3 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                <span className="font-mono">02. Comprensia Language (.pdf / .txt)</span>
                <FileText size={18} aria-hidden="true" />
              </div>
              <h3 className="font-display text-xl font-bold text-[var(--text-primary)]">
                {t.card2Title}
              </h3>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                {t.card2Desc} Sube documentos reales en PDF con capa de texto, TXT, Markdown o HTML hasta 5 MB y protege fechas, cifras y negaciones legales.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/language')}
              className="text-sm font-semibold text-[var(--interactive)] hover:underline cursor-pointer self-start pt-2"
            >
              {t.card2Cta}
            </button>
          </article>

          <article className="md:col-span-5 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 space-y-3 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                <span className="font-mono">03. Comprensia Projects (Modo mixto nube)</span>
                <Cloud size={18} aria-hidden="true" />
              </div>
              <h3 className="font-display text-xl font-bold text-[var(--text-primary)]">
                Espacio público de demostración y cuentas privadas
              </h3>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                Prueba sin registro o accede con Google para guardar proyectos, historiales de auditorías, triaje de hallazgos por rol y registro anonimizado de pruebas con personas.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/projects')}
              className="text-sm font-semibold text-[var(--interactive)] hover:underline cursor-pointer self-start pt-2"
            >
              Abrir proyectos y nube privada
            </button>
          </article>

          <article className="md:col-span-7 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 space-y-3 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                <span className="font-mono">04. Comprensia Access, Impact E/S/G & Governance</span>
                <ShieldCheck size={18} aria-hidden="true" />
              </div>
              <h3 className="font-display text-xl font-bold text-[var(--text-primary)]">
                {t.card3Title} · {t.card4Title}
              </h3>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                {t.card3Desc} Evalúa transferencia energética real en bytes, cobertura E/S/G sin greenwashing y aplicabilidad orientativa del marco europeo y español (incluido el RD 707/2026).
              </p>
            </div>
            <div className="flex flex-wrap gap-4 pt-2">
              <button
                type="button"
                onClick={() => navigate('/access')}
                className="text-sm font-semibold text-[var(--interactive)] hover:underline cursor-pointer inline-flex items-center gap-1.5"
              >
                <Sliders size={14} aria-hidden="true" />
                {t.card3Cta}
              </button>
              <button
                type="button"
                onClick={() => navigate('/impact')}
                className="text-sm font-semibold text-[var(--text-primary)] hover:underline cursor-pointer inline-flex items-center gap-1.5"
              >
                <CheckCircle2 size={14} aria-hidden="true" />
                {t.card4Cta}
              </button>
              <button
                type="button"
                onClick={() => navigate('/standards')}
                className="text-sm font-semibold text-[var(--text-primary)] hover:underline cursor-pointer"
              >
                {t.card5CtaStd}
              </button>
            </div>
          </article>
        </div>
      </section>

      {/* Honest Pre-Commercial Offer from Memoria 5.0 */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[var(--border)] pb-4">
          <div className="space-y-1">
            <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
              {t.pricingTitle}
            </h2>
            <p className="text-sm text-[var(--text-secondary)]">
              {t.pricingSubtitle} · Estado actual: {MEMORIA_5_SUMMARY.stage}
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/pilot')}
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-lg bg-[var(--interactive)] text-white text-sm font-semibold hover:bg-[var(--interactive-hover)] cursor-pointer whitespace-nowrap"
          >
            {t.pricingCta}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {MEMORIA_5_SUMMARY.pricingOffers.map((offer) => (
            <div
              key={offer.id}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2">
                <p className="text-xs text-[var(--text-muted)]">{offer.audience}</p>
                <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
                  {offer.name}
                </h3>
                <p className="font-mono text-xl font-semibold text-[var(--interactive)] tabular-nums">
                  {offer.priceLabel}
                </p>
                <p className="text-sm text-[var(--text-secondary)]">{offer.scope}</p>
              </div>
              <p className="text-xs text-[var(--text-muted)] border-t border-[var(--border)] pt-3">
                {offer.status}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
