// One row for each day with closed trades.
import { Button, Card } from "react-bootstrap";
import EmptyState from "../components/common/EmptyState.jsx";
import PageHeader from "../components/layout/PageHeader.jsx";
import { useTradePanel } from "../context/TradePanelContext.jsx";
import { useTrades } from "../context/TradesContext.jsx";
import { formatShortDate, formatWeekday } from "../rules/utils/dates.js";
import { formatMoney, plural, pnlClass } from "../utils/format.js";

const DOT = { PROFIT: "dot-profit", LOSS: "dot-loss", BREAKEVEN: "dot-even" };

function DayRow({ day }) {
  return (
    <div className="day-row">
      <div>
        <b>{formatShortDate(day.date)}</b>
        <div className="hint">{formatWeekday(day.date)}</div>
      </div>
      <div className="d-flex flex-wrap align-items-center gap-1 min-w-0">
        {day.trades.map((trade) => (
          <i key={trade.id} className={`dot ${DOT[trade.result]}`} title={`${trade.pair} ${trade.result}`} />
        ))}
        <span className="hint ms-2">{day.trades.map((trade) => trade.pair).join(", ")}</span>
      </div>
      <div className="label d-none d-sm-block">{plural(day.trades.length, "trade")}</div>
      <div className={`num text-end fw-semibold ${pnlClass(day.net)}`}>{formatMoney(day.net)}</div>
    </div>
  );
}

export default function DailyStatsPage() {
  const { stats } = useTrades();
  const { openNewTrade } = useTradePanel();

  const emptyMessage = stats.openTrades.length
    ? "Your running trades show up here once you close them as profit, loss or breakeven."
    : "Each day you close a trade gets a row here with its net P&L.";

  return (
    <>
      <PageHeader title="Daily stats" subtitle="Every trading day, newest first. Closed trades only." />
      <Card as="section">
        <Card.Body>
          {stats.days.length > 0 ? (
            stats.days.map((day) => <DayRow key={day.date} day={day} />)
          ) : (
            <EmptyState
              title="No trading days yet"
              message={emptyMessage}
              action={<Button onClick={() => openNewTrade()}>+ Log trade</Button>}
            />
          )}
        </Card.Body>
      </Card>
    </>
  );
}
