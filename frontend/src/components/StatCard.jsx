export default function StatCard({
  label,
  value,
  sublabel,
  icon = null,
  tone = 'blue',
  loading = false,
}) {
  const IconComponent = icon;

  return (
    <article className={`stat-card stat-tone-${tone}`}>
      <div className="stat-card-top">
        <span className="stat-label">{label}</span>
        {IconComponent && (
          <span className="stat-icon" aria-hidden="true">
            <IconComponent size={18} />
          </span>
        )}
      </div>

      <div className="stat-value-row">
        {loading ? (
          <span className="stat-skeleton" aria-label="Loading metric" />
        ) : (
          <span className="stat-value">{value}</span>
        )}
      </div>

      {sublabel && <p className="stat-sublabel">{sublabel}</p>}
    </article>
  );
}
