// The full trade table for tablets and larger. Same columns as the Notion "Trades Journal", plus P&L ($).
// Click a row (or press Enter on it) to open the trade.
import { Card, Table } from "react-bootstrap";
import { useTradePanel } from "../../context/TradePanelContext.jsx";
import { formatShortDate } from "../../rules/utils/dates.js";
import { formatMoney, orDash, pnlClass } from "../../utils/format.js";
import PairLabel from "../common/PairLabel.jsx";
import Pill from "../common/Pill.jsx";
import Tags from "../common/Tags.jsx";

const COLUMNS = [
  "Pairs",
  "Trade Date",
  "Trade Type",
  "Entry method",
  "Market Conditions",
  "Positive Confluences",
  "Negative Confluences",
  "Risk Level",
  "RR Ratio",
  "MaxRR",
  "Profit/Loss",
  "P&L ($)",
  "Trade Notes",
];

export default function TradeTable({ trades }) {
  const { openTradeDetails } = useTradePanel();

  return (
    <Card className="d-none d-md-block overflow-hidden">
      <Table responsive hover className="trade-table">
        <thead>
          <tr>
            {COLUMNS.map((column) => (
              // The money column is highlighted.
              <th key={column} className={column === "P&L ($)" ? "highlight" : undefined}>{column}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {trades.map((trade) => (
            <tr
              key={trade.id}
              tabIndex={0}
              aria-label={`${trade.pair} ${trade.type} on ${formatShortDate(trade.date)}, open details`}
              onClick={() => openTradeDetails(trade.id)}
              onKeyDown={(event) => event.key === "Enter" && openTradeDetails(trade.id)}
            >
              <td className="fw-semibold text-nowrap"><PairLabel pair={trade.pair} /></td>
              <td className="num text-nowrap">{formatShortDate(trade.date)}</td>
              <td><Pill value={trade.type} /></td>
              <td>{orDash(trade.entryMethod)}</td>
              <td><Tags items={trade.marketConditions} /></td>
              <td><Tags items={trade.positiveConfluences} /></td>
              <td><Tags items={trade.negativeConfluences} /></td>
              <td>{orDash(trade.riskLevel)}</td>
              <td className="num">{orDash(trade.rrRatio)}</td>
              <td className="num">{orDash(trade.maxRr)}</td>
              <td><Pill value={trade.result} /></td>
              <td className={`num ${pnlClass(trade.pnl)}`}>{formatMoney(trade.pnl)}</td>
              <td className="trade-notes">
                {trade.notes ? <span className="three-lines">{trade.notes}</span> : <span className="hint">—</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
    </Card>
  );
}
