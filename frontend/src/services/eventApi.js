const DEFAULT_API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000').replace(/\/+$/, '');

const STORAGE_KEY = 'traceguard_api_base_url';
const REQUEST_TIMEOUT_MS = 8000;

/**
 * Returns the active backend base URL (user override in localStorage or env/default).
 */
export function getApiBaseUrl() {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved && saved.trim()) {
      return saved.trim().replace(/\/+$/, '');
    }
  } catch {
    // Ignore storage access errors in restricted contexts
  }
  return DEFAULT_API_BASE_URL;
}

/**
 * Saves or clears a runtime API base URL override in localStorage.
 */
export function setApiBaseUrl(url) {
  try {
    const cleaned = (url || '').trim().replace(/\/+$/, '');
    if (!cleaned || cleaned === DEFAULT_API_BASE_URL) {
      window.localStorage.removeItem(STORAGE_KEY);
    } else {
      window.localStorage.setItem(STORAGE_KEY, cleaned);
    }
  } catch {
    // Ignore storage access errors
  }
}

export function getDefaultApiBaseUrl() {
  return DEFAULT_API_BASE_URL;
}

/**
 * Custom error class carrying structured failure metadata for UI states.
 */
export class ApiError extends Error {
  constructor(message, { status = null, isNetworkError = false, cause = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.isNetworkError = isNetworkError;
    this.cause = cause;
  }
}

async function requestJson(path, options = {}) {
  const baseUrl = getApiBaseUrl();
  const url = `${baseUrl}${path}`;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...options.headers,
      },
    });

    if (!response.ok) {
      let detail = `Backend returned HTTP ${response.status}`;
      try {
        const errorBody = await response.json();
        if (errorBody?.detail) {
          detail = typeof errorBody.detail === 'string'
            ? errorBody.detail
            : JSON.stringify(errorBody.detail);
        }
      } catch {
        // Non-JSON error body
      }
      throw new ApiError(detail, { status: response.status });
    }

    let data;
    try {
      data = await response.json();
    } catch (parseErr) {
      throw new ApiError('Received invalid JSON response from backend.', {
        status: response.status,
        cause: parseErr,
      });
    }

    return data;
  } catch (err) {
    if (err instanceof ApiError) {
      throw err;
    }

    if (err?.name === 'AbortError') {
      throw new ApiError(
        'Backend request timed out. Verify that the FastAPI server is running.',
        { isNetworkError: true, cause: err }
      );
    }

    throw new ApiError(
      'Backend disconnected. Start the FastAPI server to load forensic data.',
      { isNetworkError: true, cause: err }
    );
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Checks FastAPI backend availability via GET /health (and optionally GET /).
 */
export async function getBackendHealth() {
  const startedAt = performance.now();
  const health = await requestJson('/health');

  if (!health || typeof health !== 'object' || health.status !== 'healthy') {
    throw new ApiError('Unexpected health response from backend.');
  }

  let rootInfo = null;
  try {
    rootInfo = await requestJson('/');
  } catch {
    // /health succeeded; root metadata is optional
  }

  const latencyMs = Math.round(performance.now() - startedAt);
  return {
    connected: true,
    status: health.status,
    message: rootInfo?.message || 'Digital Forensics Backend is running',
    latencyMs,
    baseUrl: getApiBaseUrl(),
  };
}

/**
 * Retrieves forensic events (newest first) from GET /events.
 */
export async function getEvents() {
  const data = await requestJson('/events');
  if (!Array.isArray(data)) {
    throw new ApiError('Invalid /events payload: expected an array of events.');
  }
  return data;
}

/**
 * Retrieves rule-based suspicious incidents from GET /detect.
 */
export async function getIncidents() {
  const data = await requestJson('/detect');
  if (!Array.isArray(data)) {
    throw new ApiError('Invalid /detect payload: expected an array of incidents.');
  }
  return data;
}

/**
 * Submits a forensic event to POST /events.
 */
export async function createEvent(eventPayload) {
  if (!eventPayload || !eventPayload.event_type) {
    throw new ApiError('event_type is required to submit a forensic event.');
  }

  const body = {
    event_type: String(eventPayload.event_type).trim(),
    source: eventPayload.source ? String(eventPayload.source).trim() : null,
    description: eventPayload.description ? String(eventPayload.description).trim() : null,
    severity: eventPayload.severity ? String(eventPayload.severity).trim() : null,
    details:
      eventPayload.details && typeof eventPayload.details === 'object'
        ? eventPayload.details
        : null,
  };

  const created = await requestJson('/events', {
    method: 'POST',
    body: JSON.stringify(body),
  });

  if (!created || typeof created !== 'object' || typeof created.id !== 'number') {
    throw new ApiError('Invalid /events POST response from backend.');
  }

  return created;
}
