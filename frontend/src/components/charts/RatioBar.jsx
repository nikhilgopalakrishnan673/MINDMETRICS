/** A green and red bar. `profitShare` is the green part in percent; null draws an empty bar. */
export default function RatioBar({ profitShare }) {
  return (
    <div className="ratio-bar" aria-hidden="true">
      {profitShare !== null && (
        <>
          <i className="bg-success" style={{ width: `${profitShare}%` }} />
          <i className="bg-danger" style={{ width: `${100 - profitShare}%` }} />
        </>
      )}
    </div>
  );
}
