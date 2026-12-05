import { Inbox } from 'lucide-react';

export default function EmptyState({
  icon = null,
  title = 'No records available',
  description = 'No matching forensic records were returned by the backend.',
  action = null,
  compact = false,
}) {
  const IconComponent = icon || Inbox;

  return (
    <div className={`state-box state-empty ${compact ? 'state-compact' : ''}`}>
      <div className="state-icon-wrap" aria-hidden="true">
        <IconComponent size={compact ? 20 : 24} />
      </div>
      <div className="state-text">
        <p className="state-title">{title}</p>
        {description && <p className="state-subtitle">{description}</p>}
      </div>
      {action && <div className="state-action">{action}</div>}
    </div>
  );
}
