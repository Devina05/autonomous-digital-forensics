import { useState } from 'react';
import { Plus, Send, X } from 'lucide-react';
import EventTable from '../components/EventTable';
import { createEvent } from '../services/eventApi';

const INITIAL_FORM = {
  event_type: 'USB_CONNECTED',
  source: '',
  severity: 'medium',
  description: '',
  detailsJson: '{\n  "device": "/dev/sdb1",\n  "host": "ubuntu-workstation"\n}',
};

export default function Events({
  events,
  loading,
  error,
  onSelectEvent,
  onRefresh,
}) {
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [formState, setFormState] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  async function handleSubmitEvent(e) {
    e.preventDefault();
    setSubmitError('');

    let parsedDetails = null;
    const rawJson = formState.detailsJson.trim();
    if (rawJson) {
      try {
        parsedDetails = JSON.parse(rawJson);
        if (typeof parsedDetails !== 'object' || Array.isArray(parsedDetails)) {
          setSubmitError('Details JSON must be a JSON object (e.g. {"key": "value"}).');
          return;
        }
      } catch {
        setSubmitError('Details field contains invalid JSON.');
        return;
      }
    }

    setSubmitting(true);
    try {
      await createEvent({
        event_type: formState.event_type,
        source: formState.source,
        severity: formState.severity,
        description: formState.description,
        details: parsedDetails,
      });
      setShowSubmitModal(false);
      setFormState(INITIAL_FORM);
      await onRefresh();
    } catch (err) {
      setSubmitError(err.message || 'Failed to submit event to POST /events.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="page-stack">
      <div className="page-toolbar">
        <div className="page-toolbar-info">
          <span className="mono toolbar-endpoint">GET /events</span>
          <span className="toolbar-caption">
            Click any row to inspect full metadata and formatted <code>details</code> JSON.
          </span>
        </div>

        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => {
            setSubmitError('');
            setShowSubmitModal(true);
          }}
        >
          <Plus size={15} aria-hidden="true" />
          <span>Submit Event (POST /events)</span>
        </button>
      </div>

      <EventTable
        events={events}
        loading={loading}
        error={error}
        onSelectEvent={onSelectEvent}
        onRetry={onRefresh}
      />

      {showSubmitModal && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="submit-event-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !submitting) {
              setShowSubmitModal(false);
            }
          }}
        >
          <div className="modal-panel modal-panel-sm">
            <header className="modal-header">
              <div>
                <h2 id="submit-event-title" className="modal-title">
                  Submit Forensic Event
                </h2>
                <p className="modal-subtitle">
                  Sends a real payload to <code className="mono">POST /events</code>
                </p>
              </div>
              <button
                type="button"
                className="btn-icon"
                onClick={() => setShowSubmitModal(false)}
                disabled={submitting}
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </header>

            <form onSubmit={handleSubmitEvent} className="modal-body form-stack">
              {submitError && (
                <div className="form-error" role="alert">
                  {submitError}
                </div>
              )}

              <div className="form-row-2">
                <label className="form-field">
                  <span>Event Type *</span>
                  <select
                    value={formState.event_type}
                    onChange={(e) =>
                      setFormState((prev) => ({ ...prev, event_type: e.target.value }))
                    }
                    required
                  >
                    <option value="USB_CONNECTED">USB_CONNECTED</option>
                    <option value="SENSITIVE_FILE_ACCESS">SENSITIVE_FILE_ACCESS</option>
                    <option value="NETWORK_CONNECTION">NETWORK_CONNECTION</option>
                  </select>
                </label>

                <label className="form-field">
                  <span>Severity</span>
                  <select
                    value={formState.severity}
                    onChange={(e) =>
                      setFormState((prev) => ({ ...prev, severity: e.target.value }))
                    }
                  >
                    <option value="low">low</option>
                    <option value="medium">medium</option>
                    <option value="high">high</option>
                  </select>
                </label>
              </div>

              <label className="form-field">
                <span>Source</span>
                <input
                  type="text"
                  value={formState.source}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, source: e.target.value }))
                  }
                  placeholder="e.g. linux-udev-monitor"
                />
              </label>

              <label className="form-field">
                <span>Description</span>
                <input
                  type="text"
                  value={formState.description}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, description: e.target.value }))
                  }
                  placeholder="Short description of observed activity"
                />
              </label>

              <label className="form-field">
                <span>Details (JSON object)</span>
                <textarea
                  rows={4}
                  className="mono"
                  value={formState.detailsJson}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, detailsJson: e.target.value }))
                  }
                />
              </label>

              <div className="modal-footer modal-footer-inline">
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setShowSubmitModal(false)}
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  <Send size={14} aria-hidden="true" />
                  <span>{submitting ? 'Submitting...' : 'Send Event'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
