const GEMINI_KEY_STORAGE = 'ch27_user_gemini_api_key';
const GROQ_KEY_STORAGE = 'ch27_user_groq_api_key';

export interface StoredApiKeys {
  geminiKey: string;
  groqKey: string;
}

export function loadUserApiKeys(): StoredApiKeys {
  try {
    return {
      geminiKey: (localStorage.getItem(GEMINI_KEY_STORAGE) || '').trim(),
      groqKey: (localStorage.getItem(GROQ_KEY_STORAGE) || '').trim(),
    };
  } catch {
    return {geminiKey: '', groqKey: ''};
  }
}

export function saveUserApiKeys(patch: Partial<StoredApiKeys>): StoredApiKeys {
  try {
    if (patch.geminiKey !== undefined) {
      const clean = patch.geminiKey.trim();
      if (clean) localStorage.setItem(GEMINI_KEY_STORAGE, clean);
      else localStorage.removeItem(GEMINI_KEY_STORAGE);
    }
    if (patch.groqKey !== undefined) {
      const clean = patch.groqKey.trim();
      if (clean) localStorage.setItem(GROQ_KEY_STORAGE, clean);
      else localStorage.removeItem(GROQ_KEY_STORAGE);
    }
  } catch {
    // Ignore storage errors (e.g., private browsing quota)
  }
  return loadUserApiKeys();
}

export function clearUserApiKeys() {
  try {
    localStorage.removeItem(GEMINI_KEY_STORAGE);
    localStorage.removeItem(GROQ_KEY_STORAGE);
  } catch {
    // Ignore
  }
}

/**
 * Returns request headers including any user-saved browser-local API keys.
 */
export function getApiKeyHeaders(existing?: HeadersInit): Headers {
  const headers = new Headers(existing);
  const {geminiKey, groqKey} = loadUserApiKeys();
  if (geminiKey && !headers.has('x-gemini-api-key')) {
    headers.set('x-gemini-api-key', geminiKey);
  }
  if (groqKey && !headers.has('x-groq-api-key')) {
    headers.set('x-groq-api-key', groqKey);
  }
  return headers;
}

/**
 * Wrapper around global fetch for `/api/*` requests that attaches user-saved
 * browser-local API keys without mutating `window.fetch`.
 */
export function apiFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const baseHeaders = init?.headers ?? (input instanceof Request ? input.headers : undefined);
  const headers = getApiKeyHeaders(baseHeaders);
  return globalThis.fetch(input, {...init, headers});
}
