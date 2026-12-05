import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  RotateCcw,
  Save,
  Server,
  Timer,
  Wifi,
  WifiOff,
} from 'lucide-react';
import {
  getApiBaseUrl,
  getBackendHealth,
  getDefaultApiBaseUrl,
  setApiBaseUrl,
} from '../services/eventApi';

const CORS_SNIPPET = `from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)`;

export default function Settings({
  backendStatus,
  autoRefreshSeconds,
  onChangeAutoRefresh,
  onRefresh,
}) {
  const [urlInput, setUrlInput] = useState(getApiBaseUrl());
  const [testResult, setTestResult] = useState(null);
  const [testing, setTesting] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');

  async function handleSaveUrl(e) {
    e.preventDefault();
    setApiBaseUrl(urlInput);
    setSavedNotice('API base URL saved. Refreshing telemetry...');
    setTimeout(() => setSavedNotice(''), 3000);
    await onRefresh();
  }

  async function handleResetUrl() {
    const def = getDefaultApiBaseUrl();
    setUrlInput(def);
    setApiBaseUrl(def);
    setSavedNotice('Reset to default API base URL.');
    setTimeout(() => setSavedNotice(''), 3000);
    await onRefresh();
  }

  async function handleTestConnection() {
    setTesting(true);
    setTestResult(null);
    setApiBaseUrl(urlInput);

    try {
      const health = await getBackendHealth();
      setTestResult({
        ok: true,
        message: `${health.message} (status: ${health.status}, ${health.latencyMs} ms)`,
      });
      await onRefresh();
    } catch (err) {
      setTestResult({
        ok: false,
        message: err.message || 'Unable to reach FastAPI health endpoint.',
      });
    } finally {
      setTesting(false);
    }
  }

  return (
    <div className="settings-grid">
      <section className="panel settings-card">
        <div className="settings-card-header">
          <Server size={18} className="section-icon" aria-hidden="true" />
          <div>
            <h2 className="section-title">FastAPI Backend Connection</h2>
            <p className="section-subtitle">
              Configure the TraceGuard API target URL (default from{' '}
              <code>VITE_API_BASE_URL</code>)
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveUrl} className="settings-form">
          <label className="form-field">
            <span>API Base URL</span>
            <input
              type="url"
              className="mono"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="http://localhost:8000"
              required
            />
          </label>

          <div className="settings-actions">
            <button type="submit" className="btn btn-primary btn-sm">
              <Save size={14} aria-hidden="true" />
              <span>Save URL</span>
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleTestConnection}
              disabled={testing}
            >
              <Wifi size={14} aria-hidden="true" />
              <span>{testing ? 'Testing...' : 'Test Health Endpoint'}</span>
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={handleResetUrl}
            >
              <RotateCcw size={14} aria-hidden="true" />
              <span>Reset Default</span>
            </button>
          </div>

          {savedNotice && <p className="form-success">{savedNotice}</p>}

          {testResult && (
            <div
              className={`diagnostic-box ${
                testResult.ok ? 'diag-ok' : 'diag-error'
              }`}
              role="status"
            >
              {testResult.ok ? (
                <CheckCircle2 size={16} aria-hidden="true" />
              ) : (
                <WifiOff size={16} aria-hidden="true" />
              )}
              <span>{testResult.message}</span>
            </div>
          )}
        </form>

        <div className="diagnostic-meta">
          <div>
            <span className="detail-label">Current Status</span>
            <span className="mono">
              {backendStatus.state === 'connected' ? 'Connected' : 'Disconnected'}
            </span>
          </div>
          <div>
            <span className="detail-label">Default Env URL</span>
            <span className="mono">{getDefaultApiBaseUrl()}</span>
          </div>
          <div>
            <span className="detail-label">Latency</span>
            <span className="mono">
              {backendStatus.latencyMs != null
                ? `${backendStatus.latencyMs} ms`
                : '—'}
            </span>
          </div>
        </div>
      </section>

      <section className="panel settings-card">
        <div className="settings-card-header">
          <Timer size={18} className="section-icon" aria-hidden="true" />
          <div>
            <h2 className="section-title">Telemetry Polling</h2>
            <p className="section-subtitle">
              Automatic background refresh interval for events and detections
            </p>
          </div>
        </div>

        <div className="polling-options" role="radiogroup" aria-label="Auto-refresh interval">
          {[
            { value: 0, label: 'Manual only (Off)' },
            { value: 15, label: 'Every 15 seconds' },
            { value: 30, label: 'Every 30 seconds' },
            { value: 60, label: 'Every 60 seconds' },
          ].map((option) => (
            <label
              key={option.value}
              className={`polling-option ${
                autoRefreshSeconds === option.value ? 'is-selected' : ''
              }`}
            >
              <input
                type="radio"
                name="autoRefresh"
                value={option.value}
                checked={autoRefreshSeconds === option.value}
                onChange={() => onChangeAutoRefresh(option.value)}
              />
              <span>{option.label}</span>
            </label>
          ))}
        </div>
      </section>

      <section className="panel settings-card settings-card-wide">
        <div className="settings-card-header">
          <AlertTriangle size={18} className="section-icon-amber" aria-hidden="true" />
          <div>
            <h2 className="section-title">Backend CORS Requirement</h2>
            <p className="section-subtitle">
              Observed during backend inspection: <code>backend/main.py</code>{' '}
              currently does not configure <code>CORSMiddleware</code>.
            </p>
          </div>
        </div>

        <p className="cors-explanation">
          When running the Vite frontend (<code>http://localhost:5173</code>)
          against FastAPI (<code>http://localhost:8000</code>), browsers block
          cross-origin Fetch requests unless CORS headers are enabled on the
          backend. Add the following configuration to <code>backend/main.py</code>:
        </p>

        <pre className="json-viewer">
          <code>{CORS_SNIPPET}</code>
        </pre>
      </section>
    </div>
  );
}
