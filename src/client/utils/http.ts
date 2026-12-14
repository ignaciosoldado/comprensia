export async function safeParseJson<T = Record<string, unknown>>(res: Response): Promise<T | null> {
  try {
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

/**
 * Gently prepends https:// when a user enters a bare domain (e.g. "ignaciosoldado.eu")
 * without touching explicit protocols like http://, https://, file://, or javascript:
 * so security validations still reject disallowed schemes and private IPs.
 */
export function normalizeAuditUrlInput(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

export async function copyToClipboardSafe(text: string): Promise<boolean> {
  try {
    if (!navigator.clipboard?.writeText) return false;
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
