// Which colour each trade type and result gets.
const TONE = {
  BUY: "pill-profit",
  PROFIT: "pill-profit",
  SELL: "pill-loss",
  LOSS: "pill-loss",
  BREAKEVEN: "pill-even",
  RUNNING: "pill-running",
};

/** Coloured label such as BUY, SELL, PROFIT or RUNNING. */
export default function Pill({ value }) {
  return <span className={`pill ${TONE[value] ?? ""}`}>{value}</span>;
}
