/**
 * Lightweight client-side 4-digit PIN hashing helper for the optional Journal lock.
 * Stores a salted SHA-256 digest instead of plaintext digits in localStorage.
 */
const PIN_SALT = 'new-chapter-2027-journal-lock-v1';

export async function hashJournalPin(pin: string): Promise<string> {
  const input = `${PIN_SALT}:${pin}`;
  if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
    const data = new TextEncoder().encode(input);
    const digest = await crypto.subtle.digest('SHA-256', data);
    const bytes = Array.from(new Uint8Array(digest));
    return `sha256:${bytes.map((b) => b.toString(16).padStart(2, '0')).join('')}`;
  }
  // Deterministic fallback when subtle crypto is unavailable (e.g., plain HTTP)
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `fnv:${(hash >>> 0).toString(16).padStart(8, '0')}`;
}

export async function verifyJournalPin(pin: string, expectedHash?: string): Promise<boolean> {
  if (!expectedHash) return true;
  const computed = await hashJournalPin(pin);
  return computed === expectedHash;
}
