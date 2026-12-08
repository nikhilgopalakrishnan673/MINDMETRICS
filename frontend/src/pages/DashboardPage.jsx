// All-time statistics, open positions, market sessions and the calendar.
import { Button, Card, Col, Row } from "react-bootstrap";
import PnlCalendar from "../components/charts/PnlCalendar.jsx";
import RatioBar from "../components/charts/RatioBar.jsx";
import EmptyState from "../components/common/EmptyState.jsx";
import MarketSessions from "../components/dashboard/MarketSessions.jsx";
import OpenPositions from "../components/dashboard/OpenPositions.jsx";
import StatCard from "../components/dashboard/StatCard.jsx";
import PageHeader from "../components/layout/PageHeader.jsx";
import { useTradePanel } from "../context/TradePanelContext.jsx";
import { useTrades } from "../context/TradesContext.jsx";
import { formatMoney, formatPercent, plural, pnlClass } from "../utils/format.js";

/** The share of `first` in the total of both, in percent. Null when both are zero. */
function share(first, second) {
  if (first + second === 0) return null;
  return (first / (first + second)) * 100;
}

export default function DashboardPage() {
  const { trades, stats } = useTrades();
  const { openNewTrade } = useTradePanel();

  const profitFactor = stats.profitFactor === null ? "—" : stats.profitFactor.toFixed(2);

  let profitFactorNote = `${formatMoney(stats.grossProfit, { sign: false })} won · ${formatMoney(stats.grossLoss, { sign: false })} lost`;
  if (stats.grossLoss === 0) profitFactorNote = "No losing trades yet";
  if (stats.closedCount === 0) profitFactorNote = "No closed trades yet";

  const hasWinAndLoss = stats.avgWin !== null && stats.avgLoss !== null;
  const averageNote = hasWinAndLoss ? `Ratio ${(stats.avgWin / stats.avgLoss).toFixed(2)} : 1` : "Needs a win and a loss";
  const averageWin = stats.avgWin === null ? "—" : formatMoney(stats.avgWin, { sign: false });
  const averageLoss = stats.avgLoss === null ? "—" : formatMoney(-stats.avgLoss);

  return (
    <>
      <PageHeader title="Dashboard" subtitle={`All time · all pairs · ${plural(trades.length, "trade")}`} />

      {trades.length === 0 && (
        <Card className="mb-3">
          <Card.Body>
            <EmptyState
              compact
              title="No trades yet"
              message="Your net P&L, profit factor, win rates and calendar fill in as soon as you log trades."
              action={<Button onClick={() => openNewTrade()}>+ Log trade</Button>}
            />
          </Card.Body>
        </Card>
      )}

      <Row className="g-3 mb-3">
        <Col xs={12} lg={4}>
          <StatCard label="Net P&L" value={formatMoney(stats.netPnl)} valueClass={pnlClass(stats.netPnl)} foot={plural(stats.closedCount, "closed trade")} />
        </Col>
        <Col xs={6} lg={4}>
          <StatCard label="Profit factor" value={profitFactor}>
            <RatioBar profitShare={share(stats.grossProfit, stats.grossLoss)} />
            <small className="stat-foot num">{profitFactorNote}</small>
          </StatCard>
        </Col>
        <Col xs={6} lg={4}>
          <StatCard label="Avg win / avg loss" foot={averageNote}>
            <div className="d-flex flex-wrap justify-content-between column-gap-2 mt-1">
              <span className="num fs-5 fw-semibold text-success">{averageWin}</span>
              <span className="num fs-5 fw-semibold text-danger">{averageLoss}</span>
            </div>
            <RatioBar profitShare={share(stats.avgWin ?? 0, stats.avgLoss ?? 0)} />
          </StatCard>
        </Col>
      </Row>

      <Row className="g-3">
        <Col lg={5} className="d-flex flex-column gap-3">
          <OpenPositions trades={stats.openTrades} />
          <StatCard
            label="Win % · trades"
            value={stats.winRateTrades === null ? "—" : formatPercent(stats.winRateTrades)}
            ring={stats.winRateTrades}
            foot={`${stats.winCount} won · ${stats.lossCount} lost · ${stats.breakevenCount} BE`}
          />
          <StatCard
            label="Win % · days"
            value={stats.winRateDays === null ? "—" : formatPercent(stats.winRateDays)}
            ring={stats.winRateDays}
            foot={`${stats.greenDays} green of ${plural(stats.days.length, "day")}`}
          />
          <MarketSessions />
        </Col>
        <Col lg={7}>
          <PnlCalendar days={stats.days} />
        </Col>
      </Row>
    </>
  );
}
