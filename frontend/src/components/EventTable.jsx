import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDownUp,
  Eye,
  Filter,
  Search,
  ShieldAlert,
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

const STANDARD_EVENT_TYPES = [
  'USB_CONNECTED',
  'SENSITIVE_FILE_ACCESS',
  'NETWORK_CONNECTION',
];

export default function EventTable({
  events,
  loading,
  error,
  onSelectEvent,
  onRetry,
  compact = false,
  limit = null,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [severityFilter, setSeverityFilter] = useState('ALL');
  const [sortOrder, setSortOrder] = useState('desc');

  const eventTypeOptions = useMemo(() => {
    const set = new Set(STANDARD_EVENT_TYPES);
    for (const ev of events || []) {
      if (ev?.event_type) set.add(ev.event_type);
    }
    return Array.from(set).sort();
  }, [events]);

  const severityOptions = useMemo(() => {
    const set = new Set(['high', 'medium', 'low']);
    for (const ev of events || []) {
      if (ev?.severity) set.add(String(ev.severity).toLowerCase());
    }
    return Array.from(set);
  }, [events]);

  const filteredEvents = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const matched = (events || []).filter((ev) => {
      if (typeFilter !== 'ALL' && ev.event_type !== typeFilter) {
        return false;
      }

      const evSeverity = String(ev.severity || '').toLowerCase();
      if (severityFilter !== 'ALL' && evSeverity !== severityFilter) {
        return false;
      }

      if (!query) return true;

      const haystack = [
        String(ev.id ?? ''),
        ev.event_type || '',
        ev.source || '',
        ev.description || '',
        ev.severity || '',
        ev.details ? JSON.stringify(ev.details) : '',
      ]
        .join(' ')
        .toLowerCase();

      return haystack.includes(query);
    });

    const sorted = [...matched].sort((a, b) => {
      const aTime = parseTimestamp(a.timestamp)?.getTime() ?? 0;
      const bTime = parseTimestamp(b.timestamp)?.getTime() ?? 0;
      return sortOrder === 'desc' ? bTime - aTime : aTime - bTime;
    });

    return typeof limit === 'number' ? sorted.slice(0, limit) : sorted;
  }, [events, searchQuery, typeFilter, severityFilter, sortOrder, limit]);

  const hasActiveFilters =
    searchQuery.trim() !== '' || typeFilter !== 'ALL' || severityFilter !== 'ALL';

  function resetFilters() {
    setSearchQuery('');
    setTypeFilter('ALL');
    setSeverityFilter('ALL');
  }

  return (
    <div className="panel">
      {!compact && (
        <div className="table-toolbar">
          <div className="search-field">
            <Search size={16} className="search-icon" aria-hidden="true" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by ID, type, source, description, or details JSON..."
              aria-label="Search forensic events"
            />
          </div>

          <div className="filter-group">
            <label className="select-wrap">
              <Filter size={14} aria-hidden="true" />
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                aria-label="Filter by event type"
              >
                <option value="ALL">All Event Types</option>
                {eventTypeOptions.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </label>

            <label className="select-wrap">
              <ShieldAlert size={14} aria-hidden="true" />
              <select
                value={severityFilter}
                onChange={(e) => setSeverityFilter(e.target.value)}
                aria-label="Filter by severity"
              >
                <option value="ALL">All Severities</option>
                {severityOptions.map((sev) => (
                  <option key={sev} value={sev}>
                    {sev.toUpperCase()}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() =>
                setSortOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'))
              }
              title="Toggle timestamp sort direction"
            >
              <ArrowDownUp size={14} aria-hidden="true" />
              <span>{sortOrder === 'desc' ? 'Newest First' : 'Oldest First'}</span>
            </button>

            {hasActiveFilters && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={resetFilters}
              >
                Clear
              </button>
            )}
          </div>
        </div>
      )}

      {loading ? (
        <Loading
          title="Fetching forensic events..."
          subtitle="Requesting GET /events from FastAPI backend"
          compact={compact}
        />
      ) : error ? (
        <div className="state-box state-error">
          <div className="state-icon-wrap" aria-hidden="true">
            <AlertCircle size={22} />
          </div>
          <div className="state-text">
            <p className="state-title">Unable to load forensic events</p>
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
      ) : filteredEvents.length === 0 ? (
        <EmptyState
          title={
            hasActiveFilters
              ? 'No events match your filters'
              : 'No forensic events recorded'
          }
          description={
            hasActiveFilters
              ? 'Try clearing your search query or adjusting the event type and severity filters.'
              : 'The backend returned an empty event list. Events collected from Linux monitoring agents or submitted via POST /events will appear here.'
          }
          action={
            hasActiveFilters ? (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={resetFilters}
              >
                Reset Filters
              </button>
            ) : null
          }
          compact={compact}
        />
      ) : (
        <>
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Event ID</th>
                  <th>Event Type</th>
                  <th>Source</th>
                  <th>Description</th>
                  <th>Timestamp</th>
                  <th>Severity</th>
                  <th className="col-action">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredEvents.map((ev) => {
                  const severityKey = getSeverityKey(ev.severity);
                  const category = getEventCategoryMeta(ev.event_type);

                  return (
                    <tr
                      key={ev.id}
                      className="table-row-clickable"
                      onClick={() => onSelectEvent(ev)}
                    >
                      <td className="mono cell-id">#{ev.id}</td>
                      <td>
                        <span className={`event-type-chip ${category.accentClass}`}>
                          {ev.event_type}
                        </span>
                      </td>
                      <td className="cell-source">{ev.source || '—'}</td>
                      <td className="cell-description" title={ev.description || ''}>
                        {ev.description || 'No description provided'}
                      </td>
                      <td className="mono cell-timestamp">
                        {formatTimestamp(ev.timestamp)}
                      </td>
                      <td>
                        <span className={`severity-badge sev-${severityKey}`}>
                          {getSeverityLabel(ev.severity)}
                        </span>
                      </td>
                      <td className="col-action">
                        <button
                          type="button"
                          className="btn btn-ghost btn-xs"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectEvent(ev);
                          }}
                          aria-label={`Inspect event ${ev.id}`}
                        >
                          <Eye size={14} aria-hidden="true" />
                          <span>Details</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {!compact && (
            <div className="table-footer">
              <span>
                Showing <strong>{filteredEvents.length}</strong> of{' '}
                <strong>{events.length}</strong> forensic events
              </span>
              <span className="mono">Source: GET /events</span>
            </div>
          )}
        </>
      )}
    </div>
  );
}
