import React, { createContext, useContext, useEffect, useState } from 'react';

export type ColorVisionAid = 'none' | 'protanopia' | 'deuteranopia' | 'tritanopia' | 'achromatopsia';

export interface ReadingPreferences {
  fontSizePct: number;
  lineHeight: number;
  letterSpacingEm: number;
  wordSpacingEm: number;
  readingWidthCh: number;
  fontChoice: 'default' | 'atkinson' | 'lexend' | 'system';
  themeMode: 'light' | 'dark' | 'high-contrast';
  colorVisionAid: ColorVisionAid;
  highlightLinks: boolean;
  highlightHeadings: boolean;
  enhancedFocus: boolean;
  reducedMotion: boolean;
  readingGuide: boolean;
  lowDistractionMode: boolean;
  largeTargets: boolean;
  lowDataMode: boolean;
}

export const DEFAULT_PREFS: ReadingPreferences = {
  fontSizePct: 100,
  lineHeight: 1.6,
  letterSpacingEm: 0,
  wordSpacingEm: 0,
  readingWidthCh: 72,
  fontChoice: 'default',
  themeMode: 'light',
  colorVisionAid: 'none',
  highlightLinks: false,
  highlightHeadings: false,
  enhancedFocus: false,
  reducedMotion: false,
  readingGuide: false,
  lowDistractionMode: false,
  largeTargets: false,
  lowDataMode: false,
};

const STORAGE_KEY = 'comprensia_access_prefs_v2';

interface AccessContextValue {
  prefs: ReadingPreferences;
  updatePref: <K extends keyof ReadingPreferences>(key: K, value: ReadingPreferences[K]) => void;
  applyPreset: (partial: Partial<ReadingPreferences>) => void;
  resetPrefs: () => void;
  speakText: (text: string, lang?: string) => void;
  stopSpeaking: () => void;
  isSpeaking: boolean;
}

const AccessContext = createContext<AccessContextValue | null>(null);

export function AccessProvider({ children }: { children: React.ReactNode }) {
  const [prefs, setPrefs] = useState<ReadingPreferences>(() => {
    if (typeof window === 'undefined') return DEFAULT_PREFS;
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) return { ...DEFAULT_PREFS, ...JSON.parse(saved) };
    } catch {
      // ignore storage errors
    }
    return DEFAULT_PREFS;
  });

  const [guideY, setGuideY] = useState(260);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const persist = (next: ReadingPreferences) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const updatePref = <K extends keyof ReadingPreferences>(
    key: K,
    value: ReadingPreferences[K]
  ) => {
    setPrefs((prev) => {
      const next = { ...prev, [key]: value };
      persist(next);
      return next;
    });
  };

  const applyPreset = (partial: Partial<ReadingPreferences>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...partial };
      persist(next);
      return next;
    });
  };

  const resetPrefs = () => {
    setPrefs(DEFAULT_PREFS);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', prefs.themeMode === 'dark');
    root.classList.toggle('high-contrast', prefs.themeMode === 'high-contrast');
    root.classList.toggle('highlight-links', prefs.highlightLinks);
    root.classList.toggle('highlight-headings', prefs.highlightHeadings);
    root.classList.toggle('enhanced-focus', prefs.enhancedFocus);
    root.classList.toggle('reduce-motion', prefs.reducedMotion);
    root.classList.toggle('low-distraction', prefs.lowDistractionMode);
    root.classList.toggle('large-targets', prefs.largeTargets);

    const cvdClasses = ['cvd-protanopia', 'cvd-deuteranopia', 'cvd-tritanopia', 'cvd-achromatopsia'];
    cvdClasses.forEach((cls) => root.classList.remove(cls));
    if (prefs.colorVisionAid !== 'none') {
      root.classList.add(`cvd-${prefs.colorVisionAid}`);
    }

    root.style.fontSize = `${prefs.fontSizePct}%`;
    document.body.style.lineHeight = String(prefs.lineHeight);
    document.body.style.letterSpacing = `${prefs.letterSpacingEm}em`;
    document.body.style.wordSpacing = `${prefs.wordSpacingEm}em`;

    const fontMap: Record<ReadingPreferences['fontChoice'], string> = {
      default: '"DM Sans", system-ui, -apple-system, sans-serif',
      atkinson: '"Atkinson Hyperlegible", system-ui, sans-serif',
      lexend: '"Lexend", system-ui, sans-serif',
      system: 'system-ui, -apple-system, BlinkMacSystemFont, sans-serif',
    };
    document.body.style.fontFamily = fontMap[prefs.fontChoice];
  }, [prefs]);

  useEffect(() => {
    if (!prefs.readingGuide) return;
    const onMove = (e: MouseEvent) => setGuideY(e.clientY);
    window.addEventListener('mousemove', onMove, { passive: true });
    return () => window.removeEventListener('mousemove', onMove);
  }, [prefs.readingGuide]);

  const speakText = (text: string, lang = 'es-ES') => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const stopSpeaking = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
  };

  return (
    <AccessContext.Provider
      value={{ prefs, updatePref, applyPreset, resetPrefs, speakText, stopSpeaking, isSpeaking }}
    >
      {/* Deterministic SVG color-matrix filters for real-time CVD simulation/preview */}
      <svg className="sr-only" aria-hidden="true" focusable="false">
        <defs>
          <filter id="comprensia-cvd-protanopia">
            <feColorMatrix
              type="matrix"
              values="0.567 0.433 0 0 0  0.558 0.442 0 0 0  0 0.242 0.758 0 0  0 0 0 1 0"
            />
          </filter>
          <filter id="comprensia-cvd-deuteranopia">
            <feColorMatrix
              type="matrix"
              values="0.625 0.375 0 0 0  0.7 0.3 0 0 0  0 0.3 0.7 0 0  0 0 0 1 0"
            />
          </filter>
          <filter id="comprensia-cvd-tritanopia">
            <feColorMatrix
              type="matrix"
              values="0.95 0.05 0 0 0  0 0.433 0.567 0 0  0 0.475 0.525 0 0  0 0 0 1 0"
            />
          </filter>
        </defs>
      </svg>

      {children}
      {prefs.readingGuide && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed left-0 right-0 z-50 border-y-2 border-[var(--interactive)] bg-[var(--interactive)]/10"
          style={{ top: `${Math.max(0, guideY - 20)}px`, height: '40px' }}
        />
      )}
    </AccessContext.Provider>
  );
}

export function useAccess() {
  const ctx = useContext(AccessContext);
  if (!ctx) throw new Error('useAccess must be used within AccessProvider');
  return ctx;
}
