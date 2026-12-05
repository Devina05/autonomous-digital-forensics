import { useCallback, useEffect, useRef, useState } from 'react';
import EventDetails from './components/EventDetails';
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import Alerts from './pages/Alerts';
import Dashboard from './pages/Dashboard';
import Events from './pages/Events';
import Settings from './pages/Settings';
import TimelinePage from './pages/TimelinePage';
import {
  getApiBaseUrl,
  getBackendHealth,
  getEvents,
  getIncidents,
} from './services/eventApi';
import './App.css';

const VALID_PAGES = new Set([
  'overview',
  'events',
  'alerts',
  'timeline',
  'settings',
]);

const PAGE_METADATA = {
  overview: {
    title: 'Forensic Operations Overview',
    description:
      'Centralized Linux telemetry monitoring, rule-based detection, and timeline reconstruction.',
  },
  events: {
    title: 'Forensic Events',
    description:
      'Search, filter, and inspect raw system events collected by the FastAPI backend.',
  },
  alerts: {
    title: 'Security Alerts',
    description:
      'Rule-based suspicious activity patterns correlated within a 10-minute USB activity window.',
  },
  timeline: {
    title: 'Incident Timeline',
    description:
      'Chronological reconstruction of forensic events across USB, file access, and network activity.',
  },
  settings: {
    title: 'Platform Settings',
    description:
      'Configure backend API endpoint, telemetry polling, and CORS integration diagnostics.',
  },
};

function getInitialPage() {
  const hash = window.location.hash.replace(/^#\/?/, '').trim();
  return VALID_PAGES.has(hash) ? hash : 'overview';
}

export default function App() {
  const [activePage, setActivePage] = useState(getInitialPage);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [events, setEvents] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [eventsError, setEventsError] = useState(null);
  const [incidentsError, setIncidentsError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [autoRefreshSeconds, setAutoRefreshSeconds] = useState(0);

  const [backendStatus, setBackendStatus] = useState({
    state: 'checking',
    baseUrl: getApiBaseUrl(),
    latencyMs: null,
    error: null,
  });

  const inFlightRef = useRef(false);

  const navigateTo = useCallback((pageId) => {
    if (!VALID_PAGES.has(pageId)) return;
    setActivePage(pageId);
    if (window.location.hash !== `#${pageId}`) {
      window.location.hash = pageId;
    }
  }, []);

  useEffect(() => {
    function handleHashChange() {
      const next = getInitialPage();
      setActivePage(next);
    }
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const fetchSnapshot = useCallback(async () => {
    const currentBaseUrl = getApiBaseUrl();

    try {
      const health = await getBackendHealth();
      const [eventsResult, incidentsResult] = await Promise.allSettled([
        getEvents(),
        getIncidents(),
      ]);

      return {
        backendStatus: {
          state: 'connected',
          baseUrl: health.baseUrl,
          latencyMs: health.latencyMs,
          error: null,
        },
        events: eventsResult.status === 'fulfilled' ? eventsResult.value : [],
        eventsError:
          eventsResult.status === 'rejected'
            ? eventsResult.reason?.message ||
              'Failed to load events from GET /events.'
            : null,
        incidents:
          incidentsResult.status === 'fulfilled' ? incidentsResult.value : [],
        incidentsError:
          incidentsResult.status === 'rejected'
            ? incidentsResult.reason?.message ||
              'Failed to load incidents from GET /detect.'
            : null,
      };
    } catch (err) {
      const disconnectMsg =
        err?.message ||
        'Backend disconnected. Start the FastAPI server to load forensic data.';

      return {
        backendStatus: {
          state: 'disconnected',
          baseUrl: currentBaseUrl,
          latencyMs: null,
          error: disconnectMsg,
        },
        events: [],
        incidents: [],
        eventsError: disconnectMsg,
        incidentsError: disconnectMsg,
      };
    }
  }, []);

  const applySnapshot = useCallback((snapshot) => {
    setBackendStatus(snapshot.backendStatus);
    setEvents(snapshot.events);
    setIncidents(snapshot.incidents);
    setEventsError(snapshot.eventsError);
    setIncidentsError(snapshot.incidentsError);
    setLastUpdated(new Date());
    setLoading(false);
    setIsRefreshing(false);
  }, []);

  const refreshData = useCallback(
    async ({ silent = false } = {}) => {
      if (inFlightRef.current) return;
      inFlightRef.current = true;
      setIsRefreshing(true);
      if (!silent) {
        setLoading(true);
      }

      try {
        const snapshot = await fetchSnapshot();
        applySnapshot(snapshot);
      } finally {
        inFlightRef.current = false;
      }
    },
    [fetchSnapshot, applySnapshot]
  );

  useEffect(() => {
    let cancelled = false;

    fetchSnapshot().then((snapshot) => {
      if (!cancelled) {
        applySnapshot(snapshot);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [fetchSnapshot, applySnapshot]);

  useEffect(() => {
    if (!autoRefreshSeconds || autoRefreshSeconds <= 0) return undefined;
    const timer = window.setInterval(() => {
      refreshData({ silent: true });
    }, autoRefreshSeconds * 1000);
    return () => window.clearInterval(timer);
  }, [autoRefreshSeconds, refreshData]);

  const pageMeta = PAGE_METADATA[activePage] || PAGE_METADATA.overview;

  return (
    <div
      className={`app-shell ${sidebarCollapsed ? 'sidebar-is-collapsed' : ''}`}
    >
      <Sidebar
        activePage={activePage}
        onNavigate={navigateTo}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        backendStatus={backendStatus}
        eventCount={events.length}
        incidentCount={incidents.length}
      />

      <div className="app-workspace">
        <Header
          title={pageMeta.title}
          description={pageMeta.description}
          backendStatus={backendStatus}
          isRefreshing={isRefreshing}
          lastUpdated={lastUpdated}
          onRefresh={() => refreshData({ silent: true })}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main className="main-content">
          {activePage === 'overview' && (
            <Dashboard
              events={events}
              incidents={incidents}
              loading={loading}
              eventsError={eventsError}
              incidentsError={incidentsError}
              backendStatus={backendStatus}
              onSelectEvent={setSelectedEvent}
              onNavigate={navigateTo}
              onRefresh={() => refreshData()}
            />
          )}

          {activePage === 'events' && (
            <Events
              events={events}
              loading={loading}
              error={eventsError}
              onSelectEvent={setSelectedEvent}
              onRefresh={() => refreshData()}
            />
          )}

          {activePage === 'alerts' && (
            <Alerts
              incidents={incidents}
              events={events}
              loading={loading}
              error={incidentsError}
              backendConnected={backendStatus.state === 'connected'}
              onSelectEvent={setSelectedEvent}
              onRefresh={() => refreshData()}
            />
          )}

          {activePage === 'timeline' && (
            <TimelinePage
              events={events}
              incidents={incidents}
              loading={loading}
              error={eventsError}
              onSelectEvent={setSelectedEvent}
              onRefresh={() => refreshData()}
            />
          )}

          {activePage === 'settings' && (
            <Settings
              backendStatus={backendStatus}
              autoRefreshSeconds={autoRefreshSeconds}
              onChangeAutoRefresh={setAutoRefreshSeconds}
              onRefresh={() => refreshData()}
            />
          )}
        </main>
      </div>

      <EventDetails
        event={selectedEvent}
        onClose={() => setSelectedEvent(null)}
      />
    </div>
  );
}
