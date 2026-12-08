import PairLabel from "../common/PairLabel.jsx";

/** "All" plus one button for each pair the trader has logged. */
export default function PairFilter({ pairs, value, onChange }) {
  return (
    <div className="pair-filter mb-3" role="group" aria-label="Filter by pair">
      {["All", ...pairs].map((pair) => (
        <button key={pair} type="button" className="chip" aria-pressed={pair === value} onClick={() => onChange(pair)}>
          {pair === "All" ? "All" : <PairLabel pair={pair} />}
        </button>
      ))}
    </div>
  );
}
