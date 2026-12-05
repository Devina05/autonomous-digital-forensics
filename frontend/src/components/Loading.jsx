import { Loader2 } from 'lucide-react';

export default function Loading({
  title = 'Loading forensic telemetry...',
  subtitle = 'Querying FastAPI backend endpoints',
  compact = false,
}) {
  return (
    <div
      className={`state-box state-loading ${compact ? 'state-compact' : ''}`}
      role="status"
      aria-live="polite"
    >
      <Loader2 className="state-spinner" size={compact ? 20 : 28} aria-hidden="true" />
      <div className="state-text">
        <p className="state-title">{title}</p>
        {subtitle && <p className="state-subtitle">{subtitle}</p>}
      </div>
    </div>
  );
}
