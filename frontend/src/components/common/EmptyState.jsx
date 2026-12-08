/** Friendly message shown when there is no data yet, with an optional button. */
export default function EmptyState({ title, message, action, compact = false }) {
  const spacing = compact ? "py-4" : "py-5";

  return (
    <div className={`d-flex flex-column align-items-center text-center ${spacing}`}>
      <span className="empty-icon mb-3" aria-hidden="true">
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
          <path d="M3 14l4.5-4.5 3 3L17 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      <h2 className="fs-6">{title}</h2>
      {message && <p className="text-muted mt-1">{message}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}
