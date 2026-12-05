/**
 * Parses backend ISO timestamps.
 * FastAPI stores datetime.utcnow() without a timezone offset; if no offset or 'Z'
 * is present, treat it as UTC so local rendering is accurate.
 */
export function parseTimestamp(value) {
  if (!value) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;

  const str = String(value).trim();
  if (!str) return null;

  const hasTimezone = /([Zz]|[+-]\d{2}:\d{2})$/.test(str);
  const normalized = hasTimezone ? str : `${str}Z`;
  const parsed = new Date(normalized);

  if (Number.isNaN(parsed.getTime())) {
    const fallback = new Date(str);
    return Number.isNaN(fallback.getTime()) ? null : fallback;
  }
  return parsed;
}

export function formatTimestamp(value) {
  const date = parseTimestamp(value);
  if (!date) return 'Unknown timestamp';

  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}

export function formatTimeOnly(value) {
  const date = parseTimestamp(value);
  if (!date) return '--:--:--';

  return date.toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}

export function formatIsoUtc(value) {
  const date = parseTimestamp(value);
  if (!date) return '—';
  return date.toISOString();
}

export function getSeverityKey(severity) {
  const normalized = String(severity || 'unknown').trim().toLowerCase();
  if (['critical', 'high'].includes(normalized)) return 'high';
  if (['medium', 'moderate', 'warn', 'warning'].includes(normalized)) return 'medium';
  if (['low', 'info', 'informational'].includes(normalized)) return 'low';
  return 'unknown';
}

export function getSeverityLabel(severity) {
  if (!severity) return 'Unspecified';
  return String(severity).toUpperCase();
}

export function getEventCategoryMeta(eventType) {
  const normalized = String(eventType || '').trim().toUpperCase();

  if (normalized === 'USB_CONNECTED' || normalized.includes('USB')) {
    return {
      key: 'usb',
      label: 'USB Device',
      accentClass: 'cat-usb',
    };
  }

  if (normalized === 'SENSITIVE_FILE_ACCESS' || normalized.includes('FILE')) {
    return {
      key: 'file',
      label: 'Sensitive File',
      accentClass: 'cat-file',
    };
  }

  if (normalized === 'NETWORK_CONNECTION' || normalized.includes('NETWORK')) {
    return {
      key: 'network',
      label: 'Network Activity',
      accentClass: 'cat-network',
    };
  }

  return {
    key: 'system',
    label: 'System Event',
    accentClass: 'cat-system',
  };
}

/**
 * Finds the trigger event and any events within the backend's 10-minute
 * correlation window (usb_event.timestamp <= event.timestamp <= +10 minutes).
 */
export function getIncidentCorrelatedEvents(incident, events) {
  if (!incident || !Array.isArray(events) || events.length === 0) {
    return { triggerEvent: null, windowEvents: [] };
  }

  const triggerEvent =
    events.find((ev) => ev.id === incident.trigger_event_id) || null;

  if (!triggerEvent) {
    return { triggerEvent: null, windowEvents: [] };
  }

  const triggerDate = parseTimestamp(triggerEvent.timestamp);
  if (!triggerDate) {
    return { triggerEvent, windowEvents: [triggerEvent] };
  }

  const windowStartMs = triggerDate.getTime();
  const windowEndMs = windowStartMs + 10 * 60 * 1000;

  const windowEvents = events
    .filter((ev) => {
      const evDate = parseTimestamp(ev.timestamp);
      if (!evDate) return false;
      const ms = evDate.getTime();
      return ms >= windowStartMs && ms <= windowEndMs;
    })
    .sort((a, b) => {
      const aTime = parseTimestamp(a.timestamp)?.getTime() ?? 0;
      const bTime = parseTimestamp(b.timestamp)?.getTime() ?? 0;
      return aTime - bTime;
    });

  return { triggerEvent, windowEvents };
}
