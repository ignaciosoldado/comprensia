export interface RGBColor {
  r: number;
  g: number;
  b: number;
}

export interface ContrastResult {
  foreground: string;
  background: string;
  ratio: number;
  aaNormalPass: boolean;
  aaLargePass: boolean;
  aaaNormalPass: boolean;
  aaaLargePass: boolean;
  nonTextPass: boolean;
  suggestedForeground?: string;
  suggestedBackground?: string;
}

export function parseHexColor(input: string): RGBColor | null {
  const cleaned = input.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    const r = parseInt(cleaned[0] + cleaned[0], 16);
    const g = parseInt(cleaned[1] + cleaned[1], 16);
    const b = parseInt(cleaned[2] + cleaned[2], 16);
    return { r, g, b };
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    const r = parseInt(cleaned.slice(0, 2), 16);
    const g = parseInt(cleaned.slice(2, 4), 16);
    const b = parseInt(cleaned.slice(4, 6), 16);
    return { r, g, b };
  }
  return null;
}

export function parseCssColorToHex(cssColor: string): string | null {
  const trimmed = cssColor.trim();
  if (trimmed.startsWith('#')) {
    const parsed = parseHexColor(trimmed);
    return parsed ? toHex(parsed) : null;
  }
  const match = trimmed.match(/rgba?\(\s*(\d+(?:\.\d+)?)\s*[, ]\s*(\d+(?:\.\d+)?)\s*[, ]\s*(\d+(?:\.\d+)?)(?:\s*[,/]\s*(\d+(?:\.\d+)?))?\s*\)/i);
  if (!match) return null;
  const alpha = match[4] !== undefined ? Number(match[4]) : 1;
  if (alpha === 0) return null;
  return toHex({
    r: Number(match[1]),
    g: Number(match[2]),
    b: Number(match[3]),
  });
}

function channelLuminance(channel255: number): number {
  const sRGB = channel255 / 255;
  return sRGB <= 0.03928
    ? sRGB / 12.92
    : Math.pow((sRGB + 0.055) / 1.055, 2.4);
}

export function getRelativeLuminance(rgb: RGBColor): number {
  const r = channelLuminance(rgb.r);
  const g = channelLuminance(rgb.g);
  const b = channelLuminance(rgb.b);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function getContrastRatio(fgHex: string, bgHex: string): number | null {
  const fg = parseHexColor(fgHex);
  const bg = parseHexColor(bgHex);
  if (!fg || !bg) return null;
  const l1 = getRelativeLuminance(fg);
  const l2 = getRelativeLuminance(bg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}

export function toHex(rgb: RGBColor): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(rgb.r), clamp(rgb.g), clamp(rgb.b)]
      .map((n) => n.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

export function suggestForegroundForTarget(fg: RGBColor, bgHex: string, targetRatio = 4.6): string {
  const bg = parseHexColor(bgHex);
  if (!bg) return '#0F2D4A';
  const bgLum = getRelativeLuminance(bg);
  const darken = bgLum > 0.45;
  for (let step = 1; step <= 40; step++) {
    const factor = step / 40;
    const candidate: RGBColor = darken
      ? {
          r: fg.r * (1 - factor),
          g: fg.g * (1 - factor),
          b: fg.b * (1 - factor),
        }
      : {
          r: fg.r + (255 - fg.r) * factor,
          g: fg.g + (255 - fg.g) * factor,
          b: fg.b + (255 - fg.b) * factor,
        };
    const hex = toHex(candidate);
    const ratio = getContrastRatio(hex, bgHex);
    if (ratio !== null && ratio >= targetRatio) {
      return hex;
    }
  }
  return darken ? '#0F2D4A' : '#FFFFFF';
}

export function evaluateContrast(fgHex: string, bgHex: string): ContrastResult | null {
  const fg = parseHexColor(fgHex);
  const bg = parseHexColor(bgHex);
  if (!fg || !bg) return null;
  const ratio = getContrastRatio(fgHex, bgHex);
  if (ratio === null) return null;
  const aaNormalPass = ratio >= 4.5;
  const aaLargePass = ratio >= 3.0;
  const aaaNormalPass = ratio >= 7.0;
  const aaaLargePass = ratio >= 4.5;
  const nonTextPass = ratio >= 3.0;
  return {
    foreground: toHex(fg),
    background: toHex(bg),
    ratio,
    aaNormalPass,
    aaLargePass,
    aaaNormalPass,
    aaaLargePass,
    nonTextPass,
    suggestedForeground: aaNormalPass ? undefined : suggestForegroundForTarget(fg, bgHex, 4.6),
    suggestedBackground: aaNormalPass ? undefined : '#FFFFFF',
  };
}
