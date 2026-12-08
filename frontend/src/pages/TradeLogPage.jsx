// The trade log. Phones show one card per trade; 768px and up show the full table.
import { useMemo, useState } from "react";
import { Button, Card } from "react-bootstrap";
import EmptyState from "../components/common/EmptyState.jsx";
import PageHeader from "../components/layout/PageHeader.jsx";
import PairFilter from "../components/trades/PairFilter.jsx";
import TradeCardList from "../components/trades/TradeCardList.jsx";
import TradeTable from "../components/trades/TradeTable.jsx";
import { useTradePanel } from "../context/TradePanelContext.jsx";
import { useTrades } from "../context/TradesContext.jsx";
import { isClosed, sortNewestFirst, sumMoney } from "../rules/utils/stats.js";
import { formatMoney, plural, pnlClass } from "../utils/format.js";

export default function TradeLogPage() {
  const { trades, status } = useTrades();
  const { openNewTrade } = useTradePanel();
  const [selectedPair, setSelectedPair] = useState("All");

  const pairs = useMemo(() => [...new Set(trades.map((trade) => trade.pair))].sort(), [trades]);
  // If the last trade of the selected pair was deleted, go back to "All".
  const pairFilter = pairs.includes(selectedPair) ? selectedPair : "All";

  const rows = useMemo(() => {
    const matching = trades.filter((trade) => pairFilter === "All" || trade.pair === pairFilter);
    return sortNewestFirst(matching);
  }, [trades, pairFilter]);
  const closedNet = sumMoney(rows.filter(isClosed).map((trade) => trade.pnl));

  function logTrade() {
    // Start the form with the pair being looked at.
    openNewTrade(pairFilter === "All" ? {} : { pair: pairFilter });
  }

  const isEmpty = status === "ready" && trades.length === 0;

  return (
    <>
      <PageHeader
        title="Trade log"
        subtitle="Same columns as your Notion Trades Journal"
        action={<Button onClick={logTrade}>+ Log trade</Button>}
      />

      {isEmpty ? (
        <Card as="section">
          <Card.Body>
            <EmptyState
              title="No trades logged yet"
              message="Log a trade and it appears here with every column from your Notion journal. Click a trade to view, edit or delete it."
              action={<Button onClick={logTrade}>+ Log your first trade</Button>}
            />
          </Card.Body>
        </Card>
      ) : (
        <>
          <PairFilter pairs={pairs} value={pairFilter} onChange={setSelectedPair} />
          <TradeCardList trades={rows} />
          <TradeTable trades={rows} />
          <div className="d-flex flex-wrap justify-content-between gap-3 mt-2 small text-muted">
            <span>
              {plural(rows.length, "trade")} · closed P&amp;L <b className={`num ${pnlClass(closedNet)}`}>{formatMoney(closedNet)}</b>
            </span>
            <span>Click a trade to view, edit or delete it</span>
          </div>
        </>
      )}
    </>
  );
}
