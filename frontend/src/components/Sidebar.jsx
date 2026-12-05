import {
  Activity,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Clock,
  LayoutDashboard,
  Settings,
  Shield,
  X,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'events', label: 'Forensic Events', icon: Activity },
  { id: 'alerts', label: 'Security Alerts', icon: AlertTriangle },
  { id: 'timeline', label: 'Incident Timeline', icon: Clock },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function Sidebar({
  activePage,
  onNavigate,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  backendStatus,
  eventCount,
  incidentCount,
}) {
  const statusLabel =
    backendStatus.state === 'connected'
      ? 'Backend Connected'
      : backendStatus.state === 'checking'
        ? 'Checking Backend...'
        : 'Backend Disconnected';

  function handleSelect(pageId) {
    onNavigate(pageId);
    onCloseMobile();
  }

  return (
    <>
      {mobileOpen && (
        <div
          className="sidebar-overlay"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`sidebar ${collapsed ? 'is-collapsed' : ''} ${
          mobileOpen ? 'is-mobile-open' : ''
        }`}
        aria-label="Primary navigation"
      >
        <div className="sidebar-brand">
          <div className="brand-mark" aria-hidden="true">
            <Shield size={20} />
          </div>
          {!collapsed && (
            <div className="brand-copy">
              <span className="brand-name">TraceGuard</span>
              <span className="brand-tag">Digital Forensics</span>
            </div>
          )}

          <button
            type="button"
            className="btn-icon sidebar-collapse-btn"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>

          <button
            type="button"
            className="btn-icon sidebar-mobile-close"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav">
          {!collapsed && <span className="nav-section-label">Workspace</span>}
          <ul className="nav-list">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activePage === item.id;
              let badge = null;
              let badgeTone = 'neutral';

              if (backendStatus.state === 'connected') {
                if (item.id === 'events' && typeof eventCount === 'number') {
                  badge = eventCount;
                } else if (item.id === 'alerts' && typeof incidentCount === 'number') {
                  badge = incidentCount;
                  if (incidentCount > 0) badgeTone = 'alert';
                }
              }

              return (
                <li key={item.id}>
                  <button
                    type="button"
                    className={`nav-item ${isActive ? 'is-active' : ''}`}
                    onClick={() => handleSelect(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    title={collapsed ? item.label : undefined}
                  >
                    <Icon size={18} className="nav-icon" aria-hidden="true" />
                    {!collapsed && (
                      <>
                        <span className="nav-label">{item.label}</span>
                        {badge !== null && (
                          <span className={`nav-badge nav-badge-${badgeTone}`}>
                            {badge}
                          </span>
                        )}
                      </>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="sidebar-footer">
          <div
            className={`connection-card status-${backendStatus.state}`}
            title={`${statusLabel} (${backendStatus.baseUrl})`}
          >
            <span className="status-dot" aria-hidden="true" />
            {!collapsed && (
              <div className="connection-copy">
                <span className="connection-title">{statusLabel}</span>
                <span className="connection-url mono">{backendStatus.baseUrl}</span>
              </div>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}
