const RADIUS = 22;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** A progress ring for a percentage from 0 to 100. An empty ring when `percent` is null. */
export default function Ring({ percent }) {
  const filled = ((percent ?? 0) / 100) * CIRCUMFERENCE;

  return (
    <svg className="flex-shrink-0" width="56" height="56" viewBox="0 0 56 56" aria-hidden="true">
      <circle cx="28" cy="28" r={RADIUS} fill="none" stroke="var(--mm-surface-2)" strokeWidth="6" />
      {filled > 0 && (
        <circle
          cx="28" cy="28" r={RADIUS} fill="none" stroke="var(--mm-profit)" strokeWidth="6" strokeLinecap="round"
          strokeDasharray={`${filled} ${CIRCUMFERENCE}`} transform="rotate(-90 28 28)"
        />
      )}
    </svg>
  );
}
