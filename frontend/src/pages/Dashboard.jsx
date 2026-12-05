import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Clock,
  FileWarning,
  HardDrive,
  ShieldAlert,
  WifiOff,
} from 'lucide-react';
import AlertPanel from '../components/AlertPanel';
import EventTable from '../components/EventTable';
import StatCard from '../components/StatCard';

export default function Dashboard({
  events,
  incidents,
  loading,
  eventsError,
  incidentsError,
  backendStatus,
  onSelectEvent,
  onNavigate,
  onRefresh,
}) {
  const isConnected = backendStatus.state === 'connected';

  const totalEvents = isConnected ? events.length : '—';
  const usbEvents = isConnected
    ? events.filter(
        (ev) => String(ev.event_type || '').toUpperCase() === 'USB_CONNECTED'
      ).length
    : '—';
  const sensitiveFileEvents = isConnected
    ? events.filter(
        (ev) =>
          String(ev.event_type || '').toUpperCase() === 'SENSITIVE_FILE_ACCESS'
      ).length
    : '—';
  const suspiciousIncidents =
    isConnected && !incidentsError ? incidents.length : '—';

  return (
    <div className="page-stack">
      {backendStatus.state === 'disconnected' && (
        <div className="connection-banner" role="alert">
          <div className="connection-banner-icon" aria-hidden="true">
            <WifiOff size={20} />
          </div>
          <div className="connection-banner-copy">
            <strong>Backend disconnected. Start the FastAPI server to load forensic data.</strong>
            <span>
              Expected API endpoint: <code className="mono">{backendStatus.baseUrl}</code>
              {backendStatus.error ? ` — ${backendStatus.error}` : ''}
            </span>
          </div>
          <div className="connection-banner-actions">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onNavigate('settings')}
            >
              Check Settings
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={onRefresh}
            >
              Retry
            </button>
          </div>
        </div>
      )}

      <section className="stats-grid" aria-label="Forensic Telemetry Summary">
        <StatCard
          label="Total Events"
          value={totalEvents}
          sublabel={
            isConnected
              ? 'Records retrieved from GET /events'
              : 'Waiting for backend connection'
          }
          icon={Activity}
          tone="blue"
          loading={loading && !isConnected}
        />
        <StatCard
          label="USB Events"
          value={usbEvents}
          sublabel="USB_CONNECTED detections"
          icon={HardDrive}
          tone="amber"
          loading={loading && !isConnected}
        />
        <StatCard
          label="Sensitive File Access"
          value={sensitiveFileEvents}
          sublabel="SENSITIVE_FILE_ACCESS detections"
          icon={FileWarning}
          tone="cyan"
          loading={loading && !isConnected}
        />
        <StatCard
          label="Suspicious Incidents"
          value={suspiciousIncidents}
          sublabel="Rule-based matches from GET /detect"
          icon={ShieldAlert}
          tone={
            typeof suspiciousIncidents === 'number' && suspiciousIncidents > 0
              ? 'red'
              : 'emerald'
          }
          loading={loading && !isConnected}
        />
      </section>

      <div className="overview-grid">
        <section className="section-block">
          <div className="section-header">
            <div className="section-heading-group">
              <AlertTriangle size={18} className="section-icon" aria-hidden="true" />
              <div>
                <h2 className="section-title">Security Alerts</h2>
                <p className="section-subtitle">
                  Rule-based pattern matches requiring investigation
                </p>
              </div>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onNavigate('alerts')}
            >
              <span>View All</span>
              <ArrowRight size={14} aria-hidden="true" />
            </button>
          </div>

          <AlertPanel
            incidents={incidents}
            events={events}
            loading={loading}
            error={incidentsError}
            onSelectEvent={onSelectEvent}
            onRetry={onRefresh}
            compact
          />
        </section>

        <section className="section-block">
          <div className="section-header">
            <div className="section-heading-group">
              <Activity size={18} className="section-icon" aria-hidden="true" />
              <div>
                <h2 className="section-title">Recent Forensic Events</h2>
                <p className="section-subtitle">
                  Latest system telemetry ordered newest first
                </p>
              </div>
            </div>
            <div className="section-actions">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => onNavigate('timeline')}
              >
                <Clock size={14} aria-hidden="true" />
                <span>Timeline</span>
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => onNavigate('events')}
              >
                <span>All Events</span>
                <ArrowRight size={14} aria-hidden="true" />
              </button>
            </div>
          </div>

          <EventTable
            events={events}
            loading={loading}
            error={eventsError}
            onSelectEvent={onSelectEvent}
            onRetry={onRefresh}
            compact
            limit={6}
          />
        </section>
      </div>
    </div>
  );
}
