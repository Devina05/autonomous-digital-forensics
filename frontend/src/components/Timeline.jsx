import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDownUp,
  Clock,
  Cpu,
  Eye,
  FileWarning,
  Globe,
  HardDrive,
} from 'lucide-react';
import {
  formatTimestamp,
  getEventCategoryMeta,
  getSeverityKey,
  getSeverityLabel,
  parseTimestamp,
} from '../utils/forensics';
import EmptyState from './EmptyState';
import Loading from './Loading';

function getCategoryIcon(categoryKey) {
  switch (categoryKey) {
    case 'usb':
      return HardDrive;
    case 'file':
      return FileWarning;
    case 'network':
      return Globe;
    default:
      return Cpu;
  }
}

export default function Timeline({
  events,
  incidents,
  loading,
  error,
  onSelectEvent,
  onRetry,
}) {
  const [chronologicalOrder, setChronologicalOrder] = useState('asc');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const triggerEventIds = useMemo(() => {
    const ids = new Set();
    for (const inc of incidents || []) {
      if (inc?.trigger_event_id != null) {
        ids.add(inc.trigger_event_id);
      }
    }
    return ids;
  }, [incidents]);

  const sortedEvents = useMemo(() => {
    const filtered = (events || []).filter((ev) => {
      if (categoryFilter === 'all') return true;
      return getEventCategoryMeta(ev.event_type).key === categoryFilter;
    });

    return [...filtered].sort((a, b) => {
      const aTime = parseTimestamp(a.timestamp)?.getTime() ?? 0;
      const bTime = parseTimestamp(b.timestamp)?.getTime() ?? 0;
      return chronologicalOrder === 'asc' ? aTime - bTime : bTime - aTime;
    });
  }, [events, categoryFilter, chronologicalOrder]);

  return (
    <div className="panel">
      <div className="timeline-toolbar">
        <div className="timeline-legend">
          <button
            type="button"
            className={`legend-filter ${categoryFilter === 'all' ? 'is-active' : ''}`}
            onClick={() => setCategoryFilter('all')}
          >
            All Categories
          </button>
          <button
            type="button"
            className={`legend-filter cat-usb ${categoryFilter === 'usb' ? 'is-active' : ''}`}
            onClick={() => setCategoryFilter('usb')}
          >
            <HardDrive size={13} aria-hidden="true" />
            USB
          </button>
          <button
            type="button"
            className={`legend-filter cat-file ${categoryFilter === 'file' ? 'is-active' : ''}`}
            onClick={() => setCategoryFilter('file')}
          >
            <FileWarning size={13} aria-hidden="true" />
            Sensitive File
          </button>
          <button
            type="button"
            className={`legend-filter cat-network ${
              categoryFilter === 'network' ? 'is-active' : ''
            }`}
            onClick={() => setCategoryFilter('network')}
          >
            <Globe size={13} aria-hidden="true" />
            Network
          </button>
          <button
            type="button"
            className={`legend-filter cat-system ${
              categoryFilter === 'system' ? 'is-active' : ''
            }`}
            onClick={() => setCategoryFilter('system')}
          >
            <Cpu size={13} aria-hidden="true" />
            Other
          </button>
        </div>

        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() =>
            setChronologicalOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'))
          }
        >
          <ArrowDownUp size={14} aria-hidden="true" />
          <span>
            {chronologicalOrder === 'asc'
              ? 'Chronological (Oldest → Newest)'
              : 'Reverse (Newest → Oldest)'}
          </span>
        </button>
      </div>

      {loading ? (
        <Loading
          title="Reconstructing forensic timeline..."
          subtitle="Ordering backend events by timestamp"
        />
      ) : error ? (
        <div className="state-box state-error">
          <div className="state-icon-wrap" aria-hidden="true">
            <AlertCircle size={22} />
          </div>
          <div className="state-text">
            <p className="state-title">Unable to reconstruct timeline</p>
            <p className="state-subtitle">{error}</p>
          </div>
          {onRetry && (
            <div className="state-action">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={onRetry}
              >
                Retry Request
              </button>
            </div>
          )}
        </div>
      ) : sortedEvents.length === 0 ? (
        <EmptyState
          icon={Clock}
          title="No timeline events to display"
          description={
            categoryFilter !== 'all'
              ? 'No events belong to the selected category filter.'
              : 'Once forensic events are collected in the backend, they will be reconstructed chronologically here.'
          }
        />
      ) : (
        <ol className="timeline-list">
          {sortedEvents.map((ev) => {
            const category = getEventCategoryMeta(ev.event_type);
            const severityKey = getSeverityKey(ev.severity);
            const Icon = getCategoryIcon(category.key);
            const isIncidentTrigger = triggerEventIds.has(ev.id);

            return (
              <li
                key={ev.id}
                className={`timeline-item ${isIncidentTrigger ? 'is-flagged' : ''}`}
              >
                <div
                  className={`timeline-node ${category.accentClass}`}
                  aria-hidden="true"
                >
                  <Icon size={15} />
                </div>

                <div
                  className="timeline-card"
                  onClick={() => onSelectEvent(ev)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectEvent(ev);
                    }
                  }}
                >
                  <div className="timeline-card-top">
                    <div className="timeline-badges">
                      <span className="mono timeline-id">#{ev.id}</span>
                      <span className={`event-type-chip ${category.accentClass}`}>
                        {ev.event_type}
                      </span>
                      <span className={`severity-badge sev-${severityKey}`}>
                        {getSeverityLabel(ev.severity)}
                      </span>
                      {isIncidentTrigger && (
                        <span className="trigger-pill">Detection Trigger</span>
                      )}
                    </div>

                    <time className="mono timeline-time" dateTime={ev.timestamp}>
                      {formatTimestamp(ev.timestamp)}
                    </time>
                  </div>

                  <p className="timeline-description">
                    {ev.description || 'No event description provided.'}
                  </p>

                  <div className="timeline-card-footer">
                    <span className="timeline-source">
                      Source: <strong>{ev.source || 'Unknown'}</strong>
                    </span>
                    <span className="timeline-inspect-hint">
                      <Eye size={13} aria-hidden="true" />
                      Inspect Event
                    </span>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
