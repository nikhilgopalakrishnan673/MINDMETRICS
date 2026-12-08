// The home page: this month's result, a quote, and shortcuts.
import { useMemo } from "react";
import { Button, Card, Col, Row } from "react-bootstrap";
import { Link } from "react-router";
import EmptyState from "../components/common/EmptyState.jsx";
import PageHeader from "../components/layout/PageHeader.jsx";
import { useProfile } from "../context/ProfileContext.jsx";
import { useTradePanel } from "../context/TradePanelContext.jsx";
import { useTrades } from "../context/TradesContext.jsx";
import { formatMonth, getQuoteOfTheDay, greetingFor, marketStatus, startOfWeekISO, todayISO } from "../rules/utils/dates.js";
import { sumMoney, summarize, tradesBetween } from "../rules/utils/stats.js";
import { formatMoney, formatPercent, plural, pnlClass } from "../utils/format.js";

/** A large shortcut card. Give it `to` for a link, or `onClick` for a button. */
function ActionCard({ to, onClick, title, subtitle }) {
  const tagProps = to ? { as: Link, to } : { as: "button", type: "button", onClick };

  return (
    <Card {...tagProps} className="clickable h-100 w-100 text-start text-decoration-none">
      <Card.Body className="d-flex justify-content-between align-items-center gap-3 w-100">
        <div className="min-w-0">
          <b className="d-block">{title}</b>
          <span className="d-block small text-muted">{subtitle}</span>
        </div>
        <span className="fs-5 text-faint" aria-hidden="true">→</span>
      </Card.Body>
    </Card>
  );
}

function MiniStat({ label, value, tone = "" }) {
  return (
    <Col xs={4}>
      <span className="label">{label}</span>
      <b className={`num d-block fs-6 ${tone}`}>{value}</b>
    </Col>
  );
}

export default function HomePage() {
  const { trades, status } = useTrades();
  const { profile } = useProfile();
  const { openNewTrade } = useTradePanel();

  const now = new Date();
  const today = todayISO();

  // This month's statistics and this week's total.
  const { monthStats, weekNet } = useMemo(() => {
    const monthStart = `${today.slice(0, 7)}-01`;
    const thisMonth = summarize(tradesBetween(trades, monthStart, today));
    const thisWeek = summarize(tradesBetween(trades, startOfWeekISO(), today));
    return { monthStats: thisMonth, weekNet: sumMoney(thisWeek.days.map((day) => day.net)) };
  }, [trades, today]);

  const quote = getQuoteOfTheDay(now);
  const firstName = profile?.name.split(" ")[0];
  const greeting = firstName ? `${greetingFor(now)}, ${firstName}` : greetingFor(now);
  const dateLine = now.toLocaleDateString("en-US", { weekday: "long", day: "numeric", month: "long" });
  const monthName = formatMonth(now.getFullYear(), now.getMonth() + 1).split(" ")[0];

  let summaryLine = "No trades yet. Log your first trade to see your numbers here.";
  if (trades.length > 0) summaryLine = "No trades logged this month yet.";
  if (monthStats.totalTrades > 0) {
    summaryLine = `${plural(monthStats.closedCount, "closed trade")} · ${monthStats.openTrades.length} still running`;
  }

  const winRate = monthStats.winRateTrades === null ? "—" : formatPercent(monthStats.winRateTrades);
  const profitFactor = monthStats.profitFactor === null ? "—" : monthStats.profitFactor.toFixed(2);

  return (
    <>
      <PageHeader title={greeting} subtitle={`${dateLine} · ${marketStatus(now)}`} />

      <Row className="g-3">
        <Col lg={7}>
          <Card as="section" className="h-100">
            <Card.Body className="p-md-4">
              <div className="label">Net P&amp;L · {monthName}</div>
              {status === "loading" ? (
                <div className="big-number num text-faint my-2">…</div>
              ) : (
                <div className={`big-number num my-2 ${pnlClass(monthStats.netPnl)}`}>{formatMoney(monthStats.netPnl)}</div>
              )}
              <div className="text-muted">{summaryLine}</div>
              <Row className="g-3 border-top mt-3 pt-2">
                <MiniStat label="This week" value={formatMoney(weekNet)} tone={pnlClass(weekNet)} />
                <MiniStat label="Win rate" value={winRate} />
                <MiniStat label="Profit factor" value={profitFactor} />
              </Row>
            </Card.Body>
          </Card>
        </Col>

        <Col lg={5}>
          <Card as="section" className="h-100">
            <Card.Body className="d-flex flex-column justify-content-between gap-3 p-md-4">
              <div className="label">Quote of the day</div>
              <blockquote className="fs-5 fw-medium mb-0">“{quote.text}”</blockquote>
              <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
                <cite className="text-muted fst-normal">{quote.author}</cite>
                <span className="hint">Refreshes daily</span>
              </div>
            </Card.Body>
          </Card>
        </Col>

        {status === "ready" && trades.length === 0 && (
          <Col xs={12}>
            <Card as="section">
              <Card.Body>
                <EmptyState
                  compact
                  title="Your journal is empty"
                  message="Every figure on this site is worked out from the trades you log. Nothing is filled in for you."
                  action={<Button onClick={() => openNewTrade()}>+ Log your first trade</Button>}
                />
              </Card.Body>
            </Card>
          </Col>
        )}

        <Col sm={4}>
          <ActionCard onClick={() => openNewTrade()} title="Log a trade" subtitle="Add today’s entries" />
        </Col>
        <Col sm={4}>
          <ActionCard to="/dashboard" title="Open dashboard" subtitle="Win rate, calendar, open positions" />
        </Col>
        <Col sm={4}>
          <ActionCard to="/daily-stats" title="Daily stats" subtitle="Day by day breakdown" />
        </Col>
      </Row>
    </>
  );
}
