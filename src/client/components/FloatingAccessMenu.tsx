import React, { useEffect, useRef, useState } from 'react';
import { Accessibility, RotateCcw, Volume2, VolumeX, X } from 'lucide-react';
import { useAccess, type ColorVisionAid } from '../context/AccessContext';
import { useI18n } from '../i18n/I18nContext';

export function FloatingAccessMenu() {
  const { prefs, updatePref, applyPreset, resetPrefs, speakText, stopSpeaking, isSpeaking } =
    useAccess();
  const { t, locale } = useI18n();
  const [open, setOpen] = useState(false);

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === 'Escape' && open) {
        e.preventDefault();
        setOpen(false);
        setTimeout(() => triggerRef.current?.focus(), 0);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  useEffect(() => {
    if (open) {
      setTimeout(() => closeBtnRef.current?.focus(), 0);
    }
  }, [open]);

  const handleClose = () => {
    setOpen(false);
    setTimeout(() => triggerRef.current?.focus(), 0);
  };

  const handleSpeakMain = () => {
    const mainEl = document.getElementById('main-content');
    const text = (mainEl?.innerText || document.body.innerText || '').trim().slice(0, 2200);
    if (!text) return;
    speakText(text, locale);
  };

  return (
    <>
      <div className="comprensia-floating-access fixed bottom-4 left-4 z-40">
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="comprensia-a11y-drawer"
          aria-label={`${t.a11yMenuOpenBtn} (Alt+A)`}
          className="inline-flex items-center gap-2 min-h-[42px] px-3.5 py-2 rounded-lg border border-[var(--border)] bg-[#0F2D4A] text-white text-xs font-semibold shadow-md hover:opacity-95 cursor-pointer"
        >
          <Accessibility size={16} aria-hidden="true" />
          <span className="hidden sm:inline">{t.a11yMenuOpenBtn}</span>
          <span className="sm:hidden">A11y</span>
        </button>
      </div>

      {open && (
        <div
          id="comprensia-a11y-drawer"
          role="dialog"
          aria-modal="false"
          aria-labelledby="comprensia-a11y-title"
          className="comprensia-floating-access fixed bottom-16 left-4 right-4 sm:right-auto sm:w-[400px] max-h-[82vh] overflow-y-auto z-50 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--text-primary)] shadow-2xl p-5 space-y-5"
        >
          <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] pb-3">
            <div>
              <h2 id="comprensia-a11y-title" className="font-display text-base font-bold">
                {t.a11yMenuTitle}
              </h2>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">Alt+A · LocalStorage</p>
            </div>
            <button
              ref={closeBtnRef}
              type="button"
              onClick={handleClose}
              aria-label={t.a11yMenuClose}
              className="inline-flex items-center justify-center min-w-[36px] min-h-[36px] rounded-lg border border-[var(--border)] hover:border-[var(--interactive)] cursor-pointer"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>

          {/* Honest non-compliance notice */}
          <p className="text-xs text-[var(--warning)] font-medium leading-relaxed border border-[var(--border)] bg-[var(--surface)] rounded-lg p-3">
            {t.a11yMenuDisclaimer}
          </p>

          {/* Speech + Quick Starter Profiles (editable individually below) */}
          <div className="space-y-2">
            <div className="flex flex-wrap gap-2">
              {!isSpeaking ? (
                <button
                  type="button"
                  onClick={handleSpeakMain}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--interactive)] text-white text-xs font-semibold cursor-pointer"
                >
                  <Volume2 size={14} aria-hidden="true" />
                  {t.a11yReadPage}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopSpeaking}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--danger)] text-[var(--danger)] text-xs font-semibold cursor-pointer"
                >
                  <VolumeX size={14} aria-hidden="true" />
                  {t.a11yStopSpeech}
                </button>
              )}

              <button
                type="button"
                onClick={resetPrefs}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border)] text-xs font-semibold hover:border-[var(--interactive)] cursor-pointer"
              >
                <RotateCcw size={13} aria-hidden="true" />
                {t.a11yMenuReset}
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1.5 pt-1 text-xs">
              <button
                type="button"
                onClick={() =>
                  applyPreset({
                    fontChoice: 'atkinson',
                    fontSizePct: 120,
                    lineHeight: 1.8,
                    themeMode: 'high-contrast',
                    enhancedFocus: true,
                    largeTargets: true,
                  })
                }
                className="px-2 py-1.5 rounded border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--interactive)] cursor-pointer text-left font-medium"
              >
                Baja visión
              </button>
              <button
                type="button"
                onClick={() =>
                  applyPreset({
                    fontChoice: 'lexend',
                    lineHeight: 1.9,
                    letterSpacingEm: 0.04,
                    wordSpacingEm: 0.1,
                    readingGuide: true,
                  })
                }
                className="px-2 py-1.5 rounded border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--interactive)] cursor-pointer text-left font-medium"
              >
                Lectura pausa
              </button>
              <button
                type="button"
                onClick={() =>
                  applyPreset({
                    reducedMotion: true,
                    lowDistractionMode: true,
                    enhancedFocus: true,
                    highlightHeadings: true,
                  })
                }
                className="px-2 py-1.5 rounded border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--interactive)] cursor-pointer text-left font-medium"
              >
                Foco y calma
              </button>
            </div>
          </div>

          {/* Sliders */}
          <div className="space-y-3 text-xs">
            <div>
              <label htmlFor="drawer-font-size" className="block font-semibold mb-1">
                {t.a11yFontScale}: <span className="font-mono">{prefs.fontSizePct}%</span>
              </label>
              <input
                id="drawer-font-size"
                type="range"
                min={90}
                max={150}
                step={5}
                value={prefs.fontSizePct}
                onChange={(e) => updatePref('fontSizePct', Number(e.target.value))}
                className="w-full"
              />
            </div>

            <div>
              <label htmlFor="drawer-line-height" className="block font-semibold mb-1">
                {t.a11yLineSpacing}: <span className="font-mono">{prefs.lineHeight}</span>
              </label>
              <input
                id="drawer-line-height"
                type="range"
                min={1.3}
                max={2.2}
                step={0.1}
                value={prefs.lineHeight}
                onChange={(e) => updatePref('lineHeight', Number(e.target.value))}
                className="w-full"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="drawer-theme" className="block font-semibold mb-1">
                  {t.a11yThemeLabel}
                </label>
                <select
                  id="drawer-theme"
                  value={prefs.themeMode}
                  onChange={(e) =>
                    updatePref('themeMode', e.target.value as typeof prefs.themeMode)
                  }
                  className="w-full min-h-9 px-2 py-1.5 rounded border border-[var(--border)] bg-[var(--surface)]"
                >
                  <option value="light">{locale === 'es' ? 'Claro (marfil)' : 'Light'}</option>
                  <option value="dark">{locale === 'es' ? 'Oscuro (azul)' : 'Dark'}</option>
                  <option value="high-contrast">{locale === 'es' ? 'Alto contraste' : 'High Contrast'}</option>
                </select>
              </div>

              <div>
                <label htmlFor="drawer-font" className="block font-semibold mb-1">
                  {t.a11yTypography}
                </label>
                <select
                  id="drawer-font"
                  value={prefs.fontChoice}
                  onChange={(e) =>
                    updatePref('fontChoice', e.target.value as typeof prefs.fontChoice)
                  }
                  className="w-full min-h-9 px-2 py-1.5 rounded border border-[var(--border)] bg-[var(--surface)]"
                >
                  <option value="default">DM Sans</option>
                  <option value="atkinson">Atkinson Hyperlegible</option>
                  <option value="lexend">Lexend</option>
                  <option value="system">System UI</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="drawer-cvd" className="block font-semibold mb-1">
                {t.a11yColorVisionAid}
              </label>
              <select
                id="drawer-cvd"
                value={prefs.colorVisionAid}
                onChange={(e) => updatePref('colorVisionAid', e.target.value as ColorVisionAid)}
                className="w-full min-h-9 px-2 py-1.5 rounded border border-[var(--border)] bg-[var(--surface)]"
              >
                <option value="none">{locale === 'es' ? 'Normal (sin filtro)' : 'Normal (no filter)'}</option>
                <option value="protanopia">Protanopia</option>
                <option value="deuteranopia">Deuteranopia</option>
                <option value="tritanopia">Tritanopia</option>
                <option value="achromatopsia">{locale === 'es' ? 'Acromatopsia (grises)' : 'Achromatopsia (grayscale)'}</option>
              </select>
            </div>
          </div>

          {/* Toggles */}
          <div className="grid grid-cols-1 gap-2 text-xs pt-1 border-t border-[var(--border)]">
            {[
              { key: 'enhancedFocus' as const, label: t.a11yEnhancedFocus },
              { key: 'reducedMotion' as const, label: t.a11yReducedMotion },
              { key: 'readingGuide' as const, label: t.a11yReadingGuide },
              { key: 'lowDistractionMode' as const, label: t.a11yLowDistraction },
              { key: 'largeTargets' as const, label: t.a11yLargeTargets },
              { key: 'highlightLinks' as const, label: 'Subrayar enlaces / Highlight links' },
            ].map((item) => (
              <label key={item.key} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={prefs[item.key]}
                  onChange={(e) => updatePref(item.key, e.target.checked)}
                />
                <span>{item.label}</span>
              </label>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
