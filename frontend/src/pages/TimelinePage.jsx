import Timeline from '../components/Timeline';

export default function TimelinePage({
  events,
  incidents,
  loading,
  error,
  onSelectEvent,
  onRefresh,
}) {
  return (
    <div className="page-stack">
      <div className="page-toolbar">
        <div className="page-toolbar-info">
          <span className="mono toolbar-endpoint">Chronological Reconstruction</span>
          <span className="toolbar-caption">
            Ordered by actual backend event timestamps. Events that triggered a{' '}
            <code>GET /detect</code> rule match are highlighted.
          </span>
        </div>
      </div>

      <Timeline
        events={events}
        incidents={incidents}
        loading={loading}
        error={error}
        onSelectEvent={onSelectEvent}
        onRetry={onRefresh}
      />
    </div>
  );
}
