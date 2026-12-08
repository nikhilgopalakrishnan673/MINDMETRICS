// A month of daily profit and loss (closed trades), with buttons to change month.
// Phones show short amounts (+180) and one-letter day names.
import { useMemo, useState } from "react";
import { Button, Card } from "react-bootstrap";
import { formatMonth, todayISO } from "../../rules/utils/dates.js";
import { formatCompact, formatMoney, plural, pnlClass } from "../../utils/format.js";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const twoDigits = (number) => String(number).padStart(2, "0");

/** The colour class for a day. `day` is undefined when nothing was closed. */
function toneFor(day) {
  if (!day) return "";
  if (day.net > 0) return "win";
  if (day.net < 0) return "loss";
  return "flat";
}

function DayCell({ date, number, day, isToday }) {
  const title = day ? `${date} · ${formatMoney(day.net)} · ${plural(day.trades.length, "trade")}` : date;

  return (
    <div className={`calendar-cell ${toneFor(day)} ${isToday ? "today" : ""}`} title={title}>
      <span className="text-faint">{number}</span>
      {day && (
        <div className="min-w-0 text-end">
          <div className={`num text-truncate fw-semibold ${pnlClass(day.net)}`}>
            <span className="d-sm-none">{formatCompact(day.net)}</span>
            <span className="d-none d-sm-inline">{formatMoney(day.net)}</span>
          </div>
          <div className="d-none d-md-block text-muted">{plural(day.trades.length, "trade")}</div>
        </div>
      )}
    </div>
  );
}

/** @param {{ days: Array<{date: string, net: number, trades: object[]}> }} props */
export default function PnlCalendar({ days }) {
  const today = todayISO();
  const [view, setView] = useState(() => ({
    year: Number(today.slice(0, 4)),
    month: Number(today.slice(5, 7)), // 1 to 12
  }));
  const daysByDate = useMemo(() => new Map(days.map((day) => [day.date, day])), [days]);

  function shiftMonth(step) {
    setView(({ year, month }) => {
      const date = new Date(year, month - 1 + step, 1);
      return { year: date.getFullYear(), month: date.getMonth() + 1 };
    });
  }

  // How many empty squares come before the 1st, and how long the month is.
  const emptySquares = new Date(view.year, view.month - 1, 1).getDay();
  const daysInMonth = new Date(view.year, view.month, 0).getDate();
  const monthPrefix = `${view.year}-${twoDigits(view.month)}`;

  const monthDays = days.filter((day) => day.date.startsWith(monthPrefix));
  const monthNet = monthDays.reduce((total, day) => total + day.net, 0);

  return (
    <Card as="section" className="h-100">
      <Card.Body className="d-flex flex-column">
        <div className="d-flex justify-content-between align-items-center gap-3 mb-3">
          <h2 className="fs-6">P&amp;L calendar</h2>
          <div className="d-flex align-items-center gap-2">
            <Button variant="light" size="sm" onClick={() => shiftMonth(-1)} aria-label="Previous month">‹</Button>
            <span className="label text-center" style={{ minWidth: "7.5rem" }} aria-live="polite">
              {formatMonth(view.year, view.month)}
            </span>
            <Button variant="light" size="sm" onClick={() => shiftMonth(1)} aria-label="Next month">›</Button>
          </div>
        </div>

        <div className="calendar-grid">
          {WEEKDAYS.map((weekday) => (
            <div key={weekday} className="hint text-center pb-1">
              <span className="d-sm-none">{weekday[0]}</span>
              <span className="d-none d-sm-inline">{weekday}</span>
            </div>
          ))}
        </div>

        <div className="calendar-grid calendar-days">
          {Array.from({ length: emptySquares }, (_, index) => <div key={`empty-${index}`} />)}
          {Array.from({ length: daysInMonth }, (_, index) => {
            const date = `${monthPrefix}-${twoDigits(index + 1)}`;
            return <DayCell key={date} date={date} number={index + 1} day={daysByDate.get(date)} isToday={date === today} />;
          })}
        </div>

        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mt-3 small text-muted">
          <div className="d-flex flex-wrap column-gap-3">
            <span><i className="dot dot-profit me-1" />Green day</span>
            <span><i className="dot dot-loss me-1" />Red day</span>
            <span><i className="dot dot-even me-1" />Breakeven</span>
            <span><i className="dot dot-today me-1" />Today</span>
          </div>
          <span className="num">Month: <b className={pnlClass(monthNet)}>{formatMoney(monthNet)}</b></span>
        </div>
      </Card.Body>
    </Card>
  );
}
