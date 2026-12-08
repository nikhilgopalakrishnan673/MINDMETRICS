import { Card } from "react-bootstrap";
import { useTradePanel } from "../../context/TradePanelContext.jsx";
import { formatShortDate } from "../../rules/utils/dates.js";
import { formatMoney, orDash, pnlClass } from "../../utils/format.js";
import PairLabel from "../common/PairLabel.jsx";
import Pill from "../common/Pill.jsx";

/** Trades marked RUNNING. Tap one to see, edit or close it. */
export default function OpenPositions({ trades }) {
  const { openTradeDetails } = useTradePanel();

  return (
    <Card as="section">
      <Card.Body>
        <div className="d-flex justify-content-between align-items-center gap-3 mb-2">
          <h2 className="fs-6">Open positions</h2>
          <span className="label">{trades.length} running</span>
        </div>

        {trades.length === 0 && (
          <p className="text-center text-muted py-3">No open positions. Trades marked RUNNING show up here.</p>
        )}

        {trades.map((trade) => (
          <button key={trade.id} type="button" className="position-row" onClick={() => openTradeDetails(trade.id)}>
            <div className="min-w-0">
              <div className="fw-semibold"><PairLabel pair={trade.pair} /> <Pill value={trade.type} /></div>
              <div className="small text-muted mt-1">
                Opened {formatShortDate(trade.date)} · Risk {orDash(trade.riskLevel)} · Target{" "}
                {trade.rrRatio === null ? "—" : `${trade.rrRatio}R`} · {orDash(trade.entryMethod)}
              </div>
            </div>
            <div className="text-end">
              <div className={`num fs-6 fw-semibold ${pnlClass(trade.pnl)}`}>{formatMoney(trade.pnl)}</div>
              <div className="hint">unrealised</div>
            </div>
          </button>
        ))}
      </Card.Body>
    </Card>
  );
}
