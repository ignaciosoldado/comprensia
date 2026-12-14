import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, FileText, Globe, ShieldCheck, Sliders } from 'lucide-react';
import type { AppRoute } from '../components/Layout';
import { useI18n } from '../i18n/I18nContext';
import { EOI_DEMODAY_INFO, MEMORIA_5_SUMMARY } from '../../shared/businessPlanData';

interface HomePageProps {
  navigate: (to: AppRoute, query?: string) => void;
}

export function HomePage({ navigate }: HomePageProps) {
  const { t } = useI18n();
  const [quickUrl, setQuickUrl] = useState('');

  const handleQuickAudit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = quickUrl.trim();
    if (cleaned) {
      navigate('/audit', `?url=${encodeURIComponent(cleaned)}`);
    } else {
      navigate('/audit');
    }
  };

  return (
    <div className="space-y-20 pb-12">
      {/* Hero Section */}
      <section className="border-b border-[var(--border)] bg-[var(--surface-elevated)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <p className="text-sm font-semibold tracking-wide text-[var(--interactive)]">
                Comprensia · {t.brandTaglineCanonical}
              </p>
              <h1
                className="font-display font-bold tracking-tight text-[var(--text-primary)] leading-[1.12]"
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

            <form
              onSubmit={handleQuickAudit}
              className="pt-2 flex flex-col sm:flex-row gap-3 max-w-xl"
              aria-label={t.heroUrlAriaLabel}
            >
              <label htmlFor="hero-url-input" className="sr-only">
                {t.heroUrlLabel}
              </label>
              <input
                id="hero-url-input"
                type="url"
                value={quickUrl}
                onChange={(e) => setQuickUrl(e.target.value)}
                placeholder="https://tu-organizacion.org/servicio"
                className="flex-1 min-h-11 px-4 py-2.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 min-h-11 px-6 py-2.5 rounded-lg font-semibold bg-[var(--interactive)] text-white hover:bg-[var(--interactive-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t.ctaAnalyse}
                <ArrowRight size={18} aria-hidden="true" />
              </button>
            </form>

            <div className="flex flex-col items-start sm:flex-row sm:flex-wrap sm:items-center gap-2.5 sm:gap-5 text-sm text-[var(--text-secondary)]">
              <button
                type="button"
                onClick={() => navigate('/demo')}
                className="font-semibold text-[var(--text-primary)] underline underline-offset-4 hover:text-[var(--interactive)] cursor-pointer"
              >
                {t.ctaDemo}
              </button>
              <span aria-hidden="true" className="hidden sm:inline">·</span>
              <button
                type="button"
                onClick={() => navigate('/pilot')}
                className="font-medium hover:text-[var(--text-primary)] underline underline-offset-4 cursor-pointer"
              >
                {t.ctaPilot}
              </button>
              <span aria-hidden="true" className="hidden sm:inline">·</span>
              <span>{t.heroNoSignupNote}</span>
            </div>
          </div>

          {/* Right column: Factual Context & Demo Day Anchor */}
          <div className="lg:col-span-5 flex flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8 space-y-6">
            <div className="space-y-3">
              <p className="text-xs font-semibold text-[var(--interactive)]">
                {t.demoDayEyebrow} · {EOI_DEMODAY_INFO.promoterSite}
              </p>
              <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
                {EOI_DEMODAY_INFO.eventTitle}
              </h2>
              <p className="text-sm text-[var(--text-secondary)]">
                {EOI_DEMODAY_INFO.dateLabel} · {EOI_DEMODAY_INFO.venue}
              </p>
              <p className="text-sm text-[var(--text-secondary)]">
                {t.demoDayDescPrefix} <strong>{MEMORIA_5_SUMMARY.promoter}</strong> {t.demoDayDescSuffix}
              </p>
            </div>

            <div className="border-t border-[var(--border)] pt-5 space-y-3">
              <p className="text-xs font-semibold text-[var(--text-muted)]">
                {t.demoDayLawEyebrow}
              </p>
              <p className="text-sm font-medium text-[var(--text-primary)]">
                {t.demoDayLawTitle}
              </p>
              <p className="text-xs text-[var(--text-muted)]">
                {t.demoDayLawDisclaimer}
              </p>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={() => navigate('/demoday')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] text-sm font-semibold text-[var(--text-primary)] hover:border-[var(--interactive)] cursor-pointer whitespace-nowrap"
              >
                {t.demoDayBtnPlan}
              </button>
              <button
                type="button"
                onClick={() => navigate('/demo')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0F2D4A] text-white text-sm font-semibold hover:opacity-95 cursor-pointer whitespace-nowrap"
              >
                {t.demoDayBtnPresentation}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Problem -> Mechanism -> Proof */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="max-w-3xl space-y-3">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
            {t.problemTitle}
          </h2>
          <p className="text-base text-[var(--text-secondary)]">
            {t.problemDesc}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <article className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 space-y-3">
            <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
              <span>01. Comprensia Audit</span>
              <Globe size={18} aria-hidden="true" />
            </div>
            <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
              {t.card1Title}
            </h3>
            <p className="text-sm text-[var(--text-secondary)]">
              {t.card1Desc}
            </p>
            <button
              type="button"
              onClick={() => navigate('/audit')}
              className="text-sm font-semibold text-[var(--interactive)] hover:underline cursor-pointer"
            >
              {t.card1Cta}
            </button>
          </article>

          <article className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 space-y-3">
            <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
              <span>02. Comprensia Language</span>
              <FileText size={18} aria-hidden="true" />
            </div>
            <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
              {t.card2Title}
            </h3>
            <p className="text-sm text-[var(--text-secondary)]">
              {t.card2Desc}
            </p>
            <button
              type="button"
              onClick={() => navigate('/language')}
              className="text-sm font-semibold text-[var(--interactive)] hover:underline cursor-pointer"
            >
              {t.card2Cta}
            </button>
          </article>

          <article className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 space-y-3">
            <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
              <span>03. Comprensia Access</span>
              <Sliders size={18} aria-hidden="true" />
            </div>
            <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
              {t.card3Title}
            </h3>
            <p className="text-sm text-[var(--text-secondary)]">
              {t.card3Desc}
            </p>
            <button
              type="button"
              onClick={() => navigate('/access')}
              className="text-sm font-semibold text-[var(--interactive)] hover:underline cursor-pointer"
            >
              {t.card3Cta}
            </button>
          </article>

          <article className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 space-y-3">
            <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
              <span>04. Comprensia Impact</span>
              <CheckCircle2 size={18} aria-hidden="true" />
            </div>
            <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
              {t.card4Title}
            </h3>
            <p className="text-sm text-[var(--text-secondary)]">
              {t.card4Desc}
            </p>
            <button
              type="button"
              onClick={() => navigate('/impact')}
              className="text-sm font-semibold text-[var(--interactive)] hover:underline cursor-pointer"
            >
              {t.card4Cta}
            </button>
          </article>

          <article className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 space-y-3 md:col-span-2">
            <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
              <span>05. Comprensia Governance</span>
              <ShieldCheck size={18} aria-hidden="true" />
            </div>
            <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
              {t.card5Title}
            </h3>
            <p className="text-sm text-[var(--text-secondary)]">
              {t.card5Desc}
            </p>
            <div className="flex flex-wrap gap-4">
              <button
                type="button"
                onClick={() => navigate('/governance')}
                className="text-sm font-semibold text-[var(--interactive)] hover:underline cursor-pointer"
              >
                {t.card5CtaGov}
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
              {t.pricingSubtitle}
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
