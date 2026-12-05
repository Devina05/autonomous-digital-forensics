import { Menu, RefreshCw, Wifi, WifiOff } from 'lucide-react';
import { formatTimestamp } from '../utils/forensics';

export default function Header({
  title,
  description,
  backendStatus,
  isRefreshing,
  lastUpdated,
  onRefresh,
  onOpenMobileMenu,
}) {
  const isConnected = backendStatus.state === 'connected';
  const isChecking = backendStatus.state === 'checking';

  return (
    <header className="top-header">
      <div className="header-left">
        <button
          type="button"
          className="btn-icon mobile-menu-btn"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
        >
          <Menu size={20} />
        </button>

        <div className="header-titles">
          <h1 className="page-title">{title}</h1>
          <p className="page-description">{description}</p>
        </div>
      </div>

      <div className="header-right">
        <div
          className={`status-pill status-${backendStatus.state}`}
          role="status"
          aria-live="polite"
          title={
            isConnected
              ? `FastAPI healthy (${backendStatus.latencyMs ?? '--'} ms)`
              : backendStatus.error || 'FastAPI backend unreachable'
          }
        >
          {isConnected ? (
            <Wifi size={14} aria-hidden="true" />
          ) : (
            <WifiOff size={14} aria-hidden="true" />
          )}
          <span>
            {isConnected
              ? 'API Connected'
              : isChecking
                ? 'Checking API...'
                : 'Backend Disconnected'}
          </span>
        </div>

        <div className="last-updated" title="Last synchronization attempt">
          <span className="last-updated-label">Last updated</span>
          <span className="last-updated-value mono">
            {lastUpdated ? formatTimestamp(lastUpdated) : 'Never'}
          </span>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={onRefresh}
          disabled={isRefreshing}
        >
          <RefreshCw
            size={15}
            className={isRefreshing ? 'spin' : ''}
            aria-hidden="true"
          />
          <span>{isRefreshing ? 'Refreshing...' : 'Refresh'}</span>
        </button>
      </div>
    </header>
  );
}
