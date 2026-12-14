import React, { useState } from 'react';
import { RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { evaluateContrast } from '../../shared/contrast';
import { useAccess, type ColorVisionAid } from '../context/AccessContext';

const LAB_SAMPLE_TEXT =
  'La cumplimentación de la presente solicitud estará supeditada a la acreditación fehaciente de los requisitos estipulados en la normativa de aplicación.';

const LAB_PLAIN_TEXT =
  'Para presentar esta solicitud, debes demostrar que cumples los requisitos establecidos en la normativa.';

export function AccessPage() {
  const { prefs, updatePref, resetPrefs, speakText, stopSpeaking, isSpeaking } = useAccess();
  const [fgColor, setFgColor] = useState('#0F2D4A');
  const [bgColor, setBgColor] = useState('#F8F7F2');

  const contrastResult = evaluateContrast(fgColor, bgColor);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <header className="space-y-3 max-w-3xl">
        <p className="text-xs font-semibold text-[var(--interactive)]">
          Comprensia Access · Personalización de lectura y laboratorio de contraste
        </p>
        <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">
          Preferencias de lectura y comprobador WCAG determinista
        </h1>
        <p className="text-base text-[var(--text-secondary)]">
          Estas opciones adaptan tu experiencia de lectura en tiempo real dentro de Comprensia y quedan disponibles desde el menú inferior izquierdo (Alt+A). Ninguna barra de preferencias sustituye la corrección estructural del código ni garantiza conformidad legal por sí sola.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Reading Preferences */}
        <section className="lg:col-span-7 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 space-y-6">
          <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
              Ajustes de lectura (persistentes en navegador)
            </h2>
            <button
              type="button"
              onClick={resetPrefs}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border)] text-xs font-semibold cursor-pointer hover:border-[var(--interactive)]"
            >
              <RotateCcw size={14} aria-hidden="true" />
              Restablecer
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-sm">
            <div>
              <label htmlFor="pref-font-size" className="block font-semibold mb-1">
                Tamaño base de texto: <span className="font-mono tabular-nums">{prefs.fontSizePct}%</span>
              </label>
              <input
                id="pref-font-size"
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
              <label htmlFor="pref-line-height" className="block font-semibold mb-1">
                Interlineado: <span className="font-mono tabular-nums">{prefs.lineHeight}</span>
              </label>
              <input
                id="pref-line-height"
                type="range"
                min={1.3}
                max={2.2}
                step={0.1}
                value={prefs.lineHeight}
                onChange={(e) => updatePref('lineHeight', Number(e.target.value))}
                className="w-full"
              />
            </div>

            <div>
              <label htmlFor="pref-letter-spacing" className="block font-semibold mb-1">
                Espaciado entre letras: <span className="font-mono tabular-nums">{prefs.letterSpacingEm} em</span>
              </label>
              <input
                id="pref-letter-spacing"
                type="range"
                min={0}
                max={0.14}
                step={0.02}
                value={prefs.letterSpacingEm}
                onChange={(e) => updatePref('letterSpacingEm', Number(e.target.value))}
                className="w-full"
              />
            </div>

            <div>
              <label htmlFor="pref-word-spacing" className="block font-semibold mb-1">
                Espaciado entre palabras: <span className="font-mono tabular-nums">{prefs.wordSpacingEm} em</span>
              </label>
              <input
                id="pref-word-spacing"
                type="range"
                min={0}
                max={0.25}
                step={0.05}
                value={prefs.wordSpacingEm}
                onChange={(e) => updatePref('wordSpacingEm', Number(e.target.value))}
                className="w-full"
              />
            </div>

            <div>
              <label htmlFor="pref-font-family" className="block font-semibold mb-1">
                Tipografía de preferencia
              </label>
              <select
                id="pref-font-family"
                value={prefs.fontChoice}
                onChange={(e) =>
                  updatePref('fontChoice', e.target.value as typeof prefs.fontChoice)
                }
                className="w-full min-h-10 px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface)]"
              >
                <option value="default">DM Sans (por defecto)</option>
                <option value="atkinson">Atkinson Hyperlegible</option>
                <option value="lexend">Lexend</option>
                <option value="system">Tipografía del sistema</option>
              </select>
            </div>

            <div>
              <label htmlFor="pref-theme" className="block font-semibold mb-1">
                Tema visual
              </label>
              <select
                id="pref-theme"
                value={prefs.themeMode}
                onChange={(e) =>
                  updatePref('themeMode', e.target.value as typeof prefs.themeMode)
                }
                className="w-full min-h-10 px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface)]"
              >
                <option value="light">Claro (marfil)</option>
                <option value="dark">Oscuro (azul profundo)</option>
                <option value="high-contrast">Alto contraste</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="pref-cvd" className="block font-semibold mb-1">
                Filtro de visión de color / comprobación daltonismo
              </label>
              <select
                id="pref-cvd"
                value={prefs.colorVisionAid}
                onChange={(e) => updatePref('colorVisionAid', e.target.value as ColorVisionAid)}
                className="w-full min-h-10 px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface)]"
              >
                <option value="none">Sin filtro (color original)</option>
                <option value="protanopia">Simulación Protanopia (matriz SVG)</option>
                <option value="deuteranopia">Simulación Deuteranopia (matriz SVG)</option>
                <option value="tritanopia">Simulación Tritanopia (matriz SVG)</option>
                <option value="achromatopsia">Acromatopsia (escala de grises)</option>
              </select>
              <p className="text-xs text-[var(--text-muted)] mt-1">
                Simulación óptica de apoyo para revisar dependencias del color; no constituye diagnóstico médico ni sustituye contraste suficiente.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[var(--border)] text-sm">
            {[
              { key: 'highlightLinks' as const, label: 'Subrayado reforzado en enlaces' },
              { key: 'highlightHeadings' as const, label: 'Resaltar encabezados estructurales' },
              { key: 'enhancedFocus' as const, label: 'Foco de teclado reforzado' },
              { key: 'reducedMotion' as const, label: 'Reducir animaciones' },
              { key: 'readingGuide' as const, label: 'Guía horizontal de lectura' },
              { key: 'lowDistractionMode' as const, label: 'Modo baja distracción' },
              { key: 'largeTargets' as const, label: 'Objetivos táctiles ampliados (≥44px)' },
              { key: 'lowDataMode' as const, label: 'Modo bajo consumo de datos' },
            ].map((toggle) => (
              <label
                key={toggle.key}
                className="flex items-center gap-2.5 p-2.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={prefs[toggle.key]}
                  onChange={(e) => updatePref(toggle.key, e.target.checked)}
                />
                <span>{toggle.label}</span>
              </label>
            ))}
          </div>

          {/* Reading Preview + TTS */}
          <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[var(--text-muted)]">
                Muestra interactiva de lectura y síntesis de voz (navegador)
              </p>
              <div className="flex gap-2">
                {!isSpeaking ? (
                  <button
                    type="button"
                    onClick={() => speakText(LAB_PLAIN_TEXT, 'es-ES')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--interactive)] text-white text-xs font-semibold cursor-pointer"
                  >
                    <Volume2 size={14} aria-hidden="true" />
                    Escuchar versión clara
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopSpeaking}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--danger)] text-[var(--danger)] text-xs font-semibold cursor-pointer"
                  >
                    <VolumeX size={14} aria-hidden="true" />
                    Detener voz
                  </button>
                )}
              </div>
            </div>
            <p className="text-xs text-[var(--text-muted)]">
              Original administrativo: «{LAB_SAMPLE_TEXT}»
            </p>
            <p className="text-sm font-medium text-[var(--text-primary)]">
              Adaptación demostrativa (no equivalencia jurídica automática): «{LAB_PLAIN_TEXT}»
            </p>
          </div>
        </section>

        {/* Deterministic WCAG Contrast Checker */}
        <section className="lg:col-span-5 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 space-y-5">
          <h2 className="font-display text-lg font-bold text-[var(--text-primary)] border-b border-[var(--border)] pb-3">
            Calculadora determinista de contraste WCAG 2.2
          </h2>

          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <label htmlFor="fg-hex" className="block font-semibold mb-1">
                Color de texto (HEX)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  aria-label="Selector visual color de texto"
                  value={fgColor.length === 7 ? fgColor : '#0F2D4A'}
                  onChange={(e) => setFgColor(e.target.value.toUpperCase())}
                  className="w-10 h-10 rounded border border-[var(--border)] cursor-pointer"
                />
                <input
                  id="fg-hex"
                  type="text"
                  value={fgColor}
                  onChange={(e) => setFgColor(e.target.value)}
                  className="w-full min-h-10 px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] font-mono"
                />
              </div>
            </div>

            <div>
              <label htmlFor="bg-hex" className="block font-semibold mb-1">
                Color de fondo (HEX)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  aria-label="Selector visual color de fondo"
                  value={bgColor.length === 7 ? bgColor : '#F8F7F2'}
                  onChange={(e) => setBgColor(e.target.value.toUpperCase())}
                  className="w-10 h-10 rounded border border-[var(--border)] cursor-pointer"
                />
                <input
                  id="bg-hex"
                  type="text"
                  value={bgColor}
                  onChange={(e) => setBgColor(e.target.value)}
                  className="w-full min-h-10 px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] font-mono"
                />
              </div>
            </div>
          </div>

          {contrastResult ? (
            <div className="space-y-4">
              <div
                className="p-5 rounded-lg border border-[var(--border)] space-y-1"
                style={{
                  color: contrastResult.foreground,
                  backgroundColor: contrastResult.background,
                }}
              >
                <p className="font-display text-lg font-bold">
                  Vista previa real de texto
                </p>
                <p className="text-sm">
                  Texto normal de ejemplo sobre el fondo seleccionado para verificar legibilidad visual.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-sm tabular-nums">
                <div className="p-3 rounded-lg bg-[var(--surface)] border border-[var(--border)]">
                  <p className="text-xs text-[var(--text-muted)]">Ratio calculado</p>
                  <p className="font-mono text-2xl font-bold">{contrastResult.ratio}:1</p>
                </div>
                <div className="p-3 rounded-lg bg-[var(--surface)] border border-[var(--border)] space-y-1 text-xs">
                  <p>
                    AA normal (≥4,5:1):{' '}
                    <strong>{contrastResult.aaNormalPass ? 'Cumple' : 'No cumple'}</strong>
                  </p>
                  <p>
                    AA grande (≥3,0:1):{' '}
                    <strong>{contrastResult.aaLargePass ? 'Cumple' : 'No cumple'}</strong>
                  </p>
                  <p>
                    AAA normal (≥7,0:1):{' '}
                    <strong>{contrastResult.aaaNormalPass ? 'Cumple' : 'No cumple'}</strong>
                  </p>
                </div>
              </div>

              {contrastResult.suggestedForeground && (
                <div className="p-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-xs space-y-1">
                  <p className="font-semibold">Alternativa sugerida para superar 4,5:1:</p>
                  <button
                    type="button"
                    onClick={() => setFgColor(contrastResult.suggestedForeground!)}
                    className="font-mono underline text-[var(--interactive)] cursor-pointer"
                  >
                    Aplicar texto {contrastResult.suggestedForeground}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-[var(--danger)]">
              Introduce códigos hexadecimales válidos (ej. #0F2D4A y #F8F7F2).
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
