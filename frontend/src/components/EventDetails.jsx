import { useEffect, useState } from 'react';
import { Check, Copy, FileCode2, ShieldAlert, X } from 'lucide-react';
import {
  formatIsoUtc,
  formatTimestamp,
  getEventCategoryMeta,
  getSeverityKey,
  getSeverityLabel,
} from '../utils/forensics';

export default function EventDetails({ event, onClose }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!event) return undefined;

    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        onClose();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [event, onClose]);

  if (!event) return null;

  const severityKey = getSeverityKey(event.severity);
  const category = getEventCategoryMeta(event.event_type);
  const formattedDetails = event.details
    ? JSON.stringify(event.details, null, 2)
    : 'null';

  async function handleCopyJson() {
    try {
      await navigator.clipboard.writeText(JSON.stringify(event, null, 2));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-details-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-panel">
        <header className="modal-header">
          <div className="modal-title-group">
            <span className={`category-pill ${category.accentClass}`}>
              {category.label}
            </span>
            <h2 id="event-details-title" className="modal-title">
              Forensic Event <span className="mono">#{event.id}</span>
            </h2>
          </div>

          <div className="modal-header-actions">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={handleCopyJson}
              title="Copy complete event record as JSON"
            >
              {copied ? <Check size={15} /> : <Copy size={15} />}
              <span>{copied ? 'Copied' : 'Copy JSON'}</span>
            </button>
            <button
              type="button"
              className="btn-icon"
              onClick={onClose}
              aria-label="Close event details"
            >
              <X size={18} />
            </button>
          </div>
        </header>

        <div className="modal-body">
          <div className="detail-grid">
            <div className="detail-field">
              <span className="detail-label">Event ID</span>
              <span className="detail-value mono">#{event.id}</span>
            </div>

            <div className="detail-field">
              <span className="detail-label">Event Type</span>
              <span className="detail-value mono">{event.event_type}</span>
            </div>

            <div className="detail-field">
              <span className="detail-label">Source</span>
              <span className="detail-value">{event.source || '—'}</span>
            </div>

            <div className="detail-field">
              <span className="detail-label">Severity</span>
              <span className="detail-value">
                <span className={`severity-badge sev-${severityKey}`}>
                  <ShieldAlert size={12} aria-hidden="true" />
                  {getSeverityLabel(event.severity)}
                </span>
              </span>
            </div>

            <div className="detail-field detail-field-wide">
              <span className="detail-label">Timestamp (Local / UTC)</span>
              <span className="detail-value mono">
                {formatTimestamp(event.timestamp)} &nbsp;·&nbsp; {formatIsoUtc(event.timestamp)}
              </span>
            </div>

            <div className="detail-field detail-field-wide">
              <span className="detail-label">Description</span>
              <p className="detail-description">
                {event.description || 'No description provided by monitoring source.'}
              </p>
            </div>
          </div>

          <section className="json-section">
            <div className="json-header">
              <span className="json-title">
                <FileCode2 size={15} aria-hidden="true" />
                Complete <code>details</code> JSON Payload
              </span>
            </div>
            <pre className="json-viewer">
              <code>{formattedDetails}</code>
            </pre>
          </section>
        </div>

        <footer className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Close Inspector
          </button>
        </footer>
      </div>
    </div>
  );
}
