// ─── Shareable State (URL + localStorage) ────────────────────────────────────
// Encodes the current source into the URL hash so any diagram can be shared
// with a single link, and mirrors it to localStorage between sessions.

const STORAGE_KEY = 'flowforge:last-code';

function encode(code: string): string {
  return btoa(unescape(encodeURIComponent(code)));
}

function decode(raw: string): string | null {
  try {
    return decodeURIComponent(escape(atob(raw)));
  } catch {
    return null;
  }
}

export function readInitialCode(fallback: string): string {
  if (typeof window === 'undefined') return fallback;
  const hash = window.location.hash.replace(/^#c=/, '');
  if (hash) {
    const fromHash = decode(hash);
    if (fromHash) return fromHash;
  }
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const fromStorage = decode(stored);
      if (fromStorage) return fromStorage;
    }
  } catch {
    /* storage unavailable */
  }
  return fallback;
}

export function persistCode(code: string): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, encode(code));
  } catch {
    /* storage unavailable */
  }
}

export function buildShareUrl(code: string): string {
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}#c=${encode(code)}`;
}
