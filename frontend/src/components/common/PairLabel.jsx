import { flagFor } from "../../utils/flags.js";

/** A flag (or a gold or silver coin) followed by the pair name, for example 🇬🇧 GBP/JPY. */
export default function PairLabel({ pair, bold = false }) {
  const icon = flagFor(pair);
  const isGold = icon.metal === "gold";

  return (
    <>
      {icon.kind === "flag" && (
        <span className="flag" title={icon.label} aria-hidden="true">{icon.emoji}</span>
      )}
      {icon.kind === "metal" && (
        <span className={`metal ${isGold ? "metal-gold" : "metal-silver"}`} title={isGold ? "Gold" : "Silver"} aria-hidden="true">
          {isGold ? "Au" : "Ag"}
        </span>
      )}
      {bold ? <b>{pair}</b> : pair}
    </>
  );
}
