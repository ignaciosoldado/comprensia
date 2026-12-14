import React, { useState } from 'react';
import { LogIn, LogOut, Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../i18n/I18nContext';
import { SUPPORTED_LOCALES } from '../i18n/locales';
import type { LocaleCode } from '../../shared/types';
import { FloatingAccessMenu } from './FloatingAccessMenu';

export type AppRoute =
  | '/'
  | '/audit'
  | '/report'
  | '/language'
  | '/projects'
  | '/access'
  | '/impact'
  | '/governance'
  | '/demo'
  | '/demoday'
  | '/pilot'
  | '/methodology'
  | '/standards'
  | '/evidence'
  | '/privacy'
  | '/accessibility'
  | '/terms';

interface LayoutProps {
  route: AppRoute;
  navigate: (to: AppRoute) => void;
  children: React.ReactNode;
}

export function Layout({ route, navigate, children }: LayoutProps) {
  const { t, locale, meta, setLocale } = useI18n();
  const { user, authReady, authError, signingIn, signInWithGoogle, logout, clearAuthError } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isPresentationMode = route === '/demo';

  const navItems: Array<{ route: AppRoute; label: string }> = [
    { route: '/audit', label: t.navAudit },
    { route: '/language', label: t.navLanguage },
    { route: '/projects', label: t.navProjects },
    { route: '/impact', label: t.navImpact },
    { route: '/demoday', label: t.navDemoDay },
  ];

  const handleNav = (e: React.MouseEvent, target: AppRoute) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    navigate(target);
  };

  if (isPresentationMode) {
    return (
      <div className="min-h-screen bg-[var(--surface)] text-[var(--text-primary)]">
        <a href="#main-content" className="skip-link">
          {t.skipToContent}
        </a>
        <main id="main-content" className="min-h-screen">
          {children}
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[var(--surface)] text-[var(--text-primary)]">
      <a href="#main-content" className="skip-link">
        {t.skipToContent}
      </a>

      {/* Strict 3-zone Top Bar Contract */}
      <header className="border-b border-[var(--border)] bg-[var(--surface-elevated)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="/"
            onClick={(e) => handleNav(e, '/')}
            className="font-display text-xl font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap shrink-0 no-underline"
          >
            Comprensia
          </a>

          <nav
            aria-label={t.navAriaLabel}
            className="hidden md:flex items-center gap-6 text-sm font-medium text-[var(--text-secondary)]"
          >
            {navItems.map((item) => {
              const active = route === item.route;
              return (
                <a
                  key={item.route}
                  href={item.route}
                  onClick={(e) => handleNav(e, item.route)}
                  aria-current={active ? 'page' : undefined}
                  className={`whitespace-nowrap shrink-0 py-1 transition-colors border-b-2 ${
                    active
                      ? 'text-[var(--text-primary)] border-[var(--interactive)] font-semibold'
                      : 'border-transparent hover:text-[var(--text-primary)] hover:border-[var(--border)]'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <a
              href="/pilot"
              onClick={(e) => handleNav(e, '/pilot')}
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-sm font-semibold rounded-lg bg-[var(--interactive)] text-white hover:bg-[var(--interactive-hover)] transition-colors whitespace-nowrap shrink-0"
            >
              {t.ctaPilot}
            </a>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? t.closeMenuLabel : t.openMenuLabel}
              className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-[var(--border)] text-[var(--text-primary)]"
            >
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            aria-label={t.mobileNavAriaLabel}
            className="md:hidden border-t border-[var(--border)] bg-[var(--surface-elevated)] px-4 py-4 space-y-2"
          >
            {navItems.map((item) => (
              <a
                key={item.route}
                href={item.route}
                onClick={(e) => handleNav(e, item.route)}
                className="block py-2.5 px-3 rounded-md text-base font-medium text-[var(--text-primary)] hover:bg-[var(--surface-subtle)]"
              >
                {item.label}
              </a>
            ))}
            <a
              href="/standards"
              onClick={(e) => handleNav(e, '/standards')}
              className="block py-2.5 px-3 rounded-md text-base font-medium text-[var(--text-primary)] hover:bg-[var(--surface-subtle)]"
            >
              {t.navStandards}
            </a>
            <a
              href="/access"
              onClick={(e) => handleNav(e, '/access')}
              className="block py-2.5 px-3 rounded-md text-base font-medium text-[var(--text-primary)] hover:bg-[var(--surface-subtle)]"
            >
              {t.accessLabLabel}
            </a>
            <a
              href="/pilot"
              onClick={(e) => handleNav(e, '/pilot')}
              className="block text-center py-2.5 px-4 rounded-lg font-semibold bg-[var(--interactive)] text-white"
            >
              {t.ctaPilot}
            </a>
          </nav>
        )}
      </header>

      {/* Quiet utility bar below header */}
      <div className="no-print border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-4 text-xs text-[var(--text-secondary)]">
          <div className="flex flex-wrap items-center gap-3">
            <a
              href="/demo"
              onClick={(e) => handleNav(e, '/demo')}
              className="font-semibold text-[var(--interactive)] hover:underline whitespace-nowrap"
            >
              {t.ctaDemo}
            </a>
            <span aria-hidden="true">·</span>
            <a
              href="/standards"
              onClick={(e) => handleNav(e, '/standards')}
              className="hover:text-[var(--text-primary)] hover:underline whitespace-nowrap"
            >
              {t.navStandards}
            </a>
            <span aria-hidden="true">·</span>
            <a
              href="/access"
              onClick={(e) => handleNav(e, '/access')}
              className="hover:text-[var(--text-primary)] hover:underline whitespace-nowrap"
            >
              {t.accessLabLabel}
            </a>
            <span aria-hidden="true">·</span>
            <a
              href="/governance"
              onClick={(e) => handleNav(e, '/governance')}
              className="hover:text-[var(--text-primary)] hover:underline whitespace-nowrap"
            >
              {t.navGovernance}
            </a>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {authReady && (
              user ? (
                <div className="inline-flex items-center gap-2 pr-2 border-r border-[var(--border)]">
                  <button
                    type="button"
                    onClick={() => navigate('/projects')}
                    className="font-semibold text-[var(--text-primary)] hover:underline whitespace-nowrap cursor-pointer"
                    title={user.email || ''}
                  >
                    {user.displayName || user.email?.split('@')[0] || 'Mi cuenta'}
                  </button>
                  <button
                    type="button"
                    onClick={() => logout()}
                    aria-label="Cerrar sesión"
                    className="inline-flex items-center gap-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer whitespace-nowrap"
                  >
                    <LogOut size={13} aria-hidden="true" />
                    <span>Salir</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={signingIn}
                  onClick={() => signInWithGoogle()}
                  className="inline-flex items-center gap-1 font-semibold text-[var(--interactive)] hover:underline whitespace-nowrap cursor-pointer pr-2 border-r border-[var(--border)]"
                >
                  <LogIn size={13} aria-hidden="true" />
                  <span>{signingIn ? 'Conectando...' : 'Acceder con Google'}</span>
                </button>
              )
            )}

            <label htmlFor="locale-select" className="whitespace-nowrap">
              {t.languageLabel}:
            </label>
            <select
              id="locale-select"
              value={locale}
              onChange={(e) => setLocale(e.target.value as LocaleCode)}
              className="rounded border border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--text-primary)] px-2 py-1 text-xs"
            >
              <optgroup label={t.euOfficialGroup}>
                {SUPPORTED_LOCALES.filter((l) => l.isEuOfficial).map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.nativeName} ({l.code})
                  </option>
                ))}
              </optgroup>
              <optgroup label={t.coOfficialGroup}>
                {SUPPORTED_LOCALES.filter((l) => !l.isEuOfficial).map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.nativeName} ({l.code})
                  </option>
                ))}
              </optgroup>
            </select>
            <span className="hidden sm:inline text-[var(--text-muted)]">
              ({meta.qaStatus === 'human-reviewed' ? t.qaReviewed : meta.qaStatus === 'machine-generated-pending-review' ? t.qaPending : t.qaPartial})
            </span>
          </div>
        </div>
      </div>

      {authError && (
        <div
          role="alert"
          className="no-print border-b border-[var(--danger)] bg-[var(--surface-elevated)] text-xs text-[var(--danger)]"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex items-center justify-between gap-4">
            <span className="font-medium">{authError}</span>
            <button
              type="button"
              onClick={clearAuthError}
              className="underline font-semibold shrink-0 cursor-pointer"
            >
              Cerrar aviso
            </button>
          </div>
        </div>
      )}

      <main id="main-content" className="flex-1">
        {children}
      </main>

      <footer className="border-t border-[var(--border)] bg-[var(--surface-elevated)] mt-16 pb-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 md:grid-cols-4 gap-8 text-sm">
          <div className="md:col-span-2 space-y-2">
            <p className="font-display font-bold text-base text-[var(--text-primary)]">
              Comprensia — {t.brandTaglineCanonical}
            </p>
            <p className="text-[var(--text-secondary)] max-w-md">
              {t.footerDesc}
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              {t.footerRights}
            </p>
          </div>

          <div className="space-y-2">
            <p className="font-semibold text-[var(--text-primary)]">{t.footerColModules}</p>
            <ul className="space-y-1.5 text-[var(--text-secondary)]">
              <li><a href="/audit" onClick={(e) => handleNav(e, '/audit')} className="hover:underline">Comprensia Audit</a></li>
              <li><a href="/language" onClick={(e) => handleNav(e, '/language')} className="hover:underline">Comprensia Language</a></li>
              <li><a href="/projects" onClick={(e) => handleNav(e, '/projects')} className="hover:underline">Comprensia Projects</a></li>
              <li><a href="/access" onClick={(e) => handleNav(e, '/access')} className="hover:underline">Comprensia Access Lab</a></li>
              <li><a href="/impact" onClick={(e) => handleNav(e, '/impact')} className="hover:underline">Comprensia Impact (E/S/G)</a></li>
              <li><a href="/governance" onClick={(e) => handleNav(e, '/governance')} className="hover:underline">Comprensia Governance</a></li>
              <li><a href="/demo" onClick={(e) => handleNav(e, '/demo')} className="hover:underline">{t.footerDemoLink}</a></li>
            </ul>
          </div>

          <div className="space-y-2">
            <p className="font-semibold text-[var(--text-primary)]">{t.footerColTransparency}</p>
            <ul className="space-y-1.5 text-[var(--text-secondary)]">
              <li><a href="/demoday" onClick={(e) => handleNav(e, '/demoday')} className="hover:underline">{t.footerDemoDayLink}</a></li>
              <li><a href="/methodology" onClick={(e) => handleNav(e, '/methodology')} className="hover:underline">{t.footerMethodologyLink}</a></li>
              <li><a href="/standards" onClick={(e) => handleNav(e, '/standards')} className="hover:underline">{t.footerStandardsLink}</a></li>
              <li><a href="/evidence" onClick={(e) => handleNav(e, '/evidence')} className="hover:underline">{t.footerEvidenceLink}</a></li>
              <li><a href="/accessibility" onClick={(e) => handleNav(e, '/accessibility')} className="hover:underline">{t.footerAccessibilityLink}</a></li>
              <li><a href="/privacy" onClick={(e) => handleNav(e, '/privacy')} className="hover:underline">{t.footerPrivacyLink}</a></li>
              <li><a href="/terms" onClick={(e) => handleNav(e, '/terms')} className="hover:underline">{t.footerTermsLink}</a></li>
            </ul>
          </div>
        </div>
      </footer>

      <FloatingAccessMenu />
    </div>
  );
}
