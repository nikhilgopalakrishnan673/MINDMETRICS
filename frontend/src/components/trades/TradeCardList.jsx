// The trade list on phones: one card per trade. Tap a card to open it.
import { Card } from "react-bootstrap";
import { useTradePanel } from "../../context/TradePanelContext.jsx";
import { formatShortDate } from "../../rules/utils/dates.js";
import { formatMoney, orDash, pnlClass } from "../../utils/format.js";
import PairLabel from "../common/PairLabel.jsx";
import Pill from "../common/Pill.jsx";
import Tags from "../common/Tags.jsx";

function CardRow({ label, children }) {
  return (
    <div className="detail-row">
      <span className="label flex-shrink-0">{label}</span>
      <div className="min-w-0 text-end">{children}</div>
    </div>
  );
}

export default function TradeCardList({ trades }) {
  const { openTradeDetails } = useTradePanel();

  return (
    <div className="d-flex d-md-none flex-column gap-3">
      {trades.map((trade) => (
        <Card
          as="article"
          key={trade.id}
          className="clickable"
          tabIndex={0}
          aria-label={`${trade.pair} ${trade.type} on ${formatShortDate(trade.date)}, open details`}
          onClick={() => openTradeDetails(trade.id)}
          onKeyDown={(event) => event.key === "Enter" && openTradeDetails(trade.id)}
        >
          <Card.Body>
            <div className="d-flex justify-content-between align-items-start gap-3">
              <div className="min-w-0">
                <div className="fw-semibold"><PairLabel pair={trade.pair} /></div>
                <div className="hint">
                  {formatShortDate(trade.date)} · {orDash(trade.entryMethod)} · Risk {orDash(trade.riskLevel)}
                </div>
              </div>
              <div className={`num fs-6 fw-semibold ${pnlClass(trade.pnl)}`}>{formatMoney(trade.pnl)}</div>
            </div>

            <div className="d-flex flex-wrap gap-2 my-2">
              <Pill value={trade.type} />
              <Pill value={trade.result} />
            </div>

            <div className="border-top">
              <CardRow label="RR / Max RR"><span className="num">{orDash(trade.rrRatio)} / {orDash(trade.maxRr)}</span></CardRow>
              <CardRow label="Market"><Tags items={trade.marketConditions} /></CardRow>
              <CardRow label="Positive"><Tags items={trade.positiveConfluences} /></CardRow>
              <CardRow label="Negative"><Tags items={trade.negativeConfluences} /></CardRow>
              {trade.notes && <p className="three-lines text-muted small mt-2">{trade.notes}</p>}
            </div>
          </Card.Body>
        </Card>
      ))}
    </div>
  );
}
