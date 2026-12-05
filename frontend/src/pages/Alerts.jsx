import { ShieldAlert } from 'lucide-react';
import AlertPanel from '../components/AlertPanel';
import { getSeverityKey } from '../utils/forensics';

export default function Alerts({
  incidents,
  events,
  loading,
  error,
  backendConnected,
  onSelectEvent,
  onRefresh,
}) {
  const highSeverityCount = backendConnected
    ? incidents.filter((inc) => getSeverityKey(inc.severity) === 'high').length
    : '—';

  return (
    <div className="page-stack">
      <div className="alerts-summary-strip">
        <div className="summary-chip">
          <span className="summary-chip-label">Detection Endpoint</span>
          <span className="mono summary-chip-value">GET /detect</span>
        </div>
        <div className="summary-chip">
          <span className="summary-chip-label">Active Rule</span>
          <span className="mono summary-chip-value">USB_FILE_NETWORK_ACTIVITY</span>
        </div>
        <div className="summary-chip">
          <span className="summary-chip-label">Matched Patterns</span>
          <span className="mono summary-chip-value">
            {backendConnected && !error ? incidents.length : '—'}
          </span>
        </div>
        <div className="summary-chip summary-chip-alert">
          <ShieldAlert size={14} aria-hidden="true" />
          <span className="summary-chip-label">High Severity</span>
          <span className="mono summary-chip-value">{highSeverityCount}</span>
        </div>
      </div>

      <AlertPanel
        incidents={incidents}
        events={events}
        loading={loading}
        error={error}
        onSelectEvent={onSelectEvent}
        onRetry={onRefresh}
      />
    </div>
  );
}
