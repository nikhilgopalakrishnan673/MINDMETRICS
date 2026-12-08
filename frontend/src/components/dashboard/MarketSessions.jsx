// Which forex market sessions are open now, drawn on a 24-hour timeline in UTC.
import { useEffect, useState } from "react";
import { Card } from "react-bootstrap";

// Standard (not daylight saving) opening hours in UTC, as on BabyPips' Forex Market Hours tool.
const SESSIONS = [
  { name: "Sydney", start: 22, end: 7, color: "var(--mm-faint)" },
  { name: "Tokyo", start: 0, end: 9, color: "var(--mm-running)" },
  { name: "London", start: 8, end: 17, color: "var(--mm-accent)" },
  { name: "New York", start: 13, end: 22, color: "var(--mm-profit)" },
];

const twoDigits = (number) => String(number).padStart(2, "0");

/** The time of day as a number, for example 13.5 for 13:30 UTC. */
const hourOfDay = (date) => date.getUTCHours() + date.getUTCMinutes() / 60;

function isOpen(session, hour) {
  // Most sessions start and end on the same day; Sydney runs past midnight.
  if (session.start < session.end) {
    return hour >= session.start && hour < session.end;
  }
  return hour >= session.start || hour < session.end;
}

/** Forex closes from Friday 22:00 UTC until Sunday 22:00 UTC. */
function isWeekend(date) {
  const day = date.getUTCDay(); // 0 is Sunday, 6 is Saturday
  const hour = hourOfDay(date);
  return day === 6 || (day === 5 && hour >= 22) || (day === 0 && hour < 22);
}

/** The bar or bars for a session, as percentages of the day. */
function barsFor({ start, end }) {
  const bar = (from, to) => ({ left: (from / 24) * 100, width: ((to - from) / 24) * 100 });

  if (start < end) return [bar(start, end)];
  return [bar(start, 24), bar(0, end)]; // split at midnight
}

export default function MarketSessions() {
  // Refresh the clock every 15 seconds.
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 15000);
    return () => clearInterval(timer);
  }, []);

  const hour = hourOfDay(now);
  const weekend = isWeekend(now);
  const openSessions = weekend ? [] : SESSIONS.filter((session) => isOpen(session, hour));
  const localTime = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const utcTime = `${twoDigits(now.getUTCHours())}:${twoDigits(now.getUTCMinutes())}`;

  let status = openSessions.map((session) => session.name).join(" + ") || "Between sessions";
  if (weekend) status = "Market closed (weekend)";

  const note = openSessions.length > 1
    ? "Session overlap: typically higher volume"
    : "Hours in UTC (standard time). Red line = now.";

  return (
    <Card as="section" aria-label="Forex market sessions">
      <Card.Body>
        <div className="d-flex justify-content-between align-items-start gap-3">
          <div className="min-w-0">
            <div className="label">Forex market session</div>
            <div className="fs-5 fw-semibold mt-1">{status}</div>
          </div>
          <div className="num small text-muted text-end flex-shrink-0">
            <div>{localTime} local</div>
            <div>{utcTime} UTC</div>
          </div>
        </div>

        <div className="position-relative mt-3 mb-1">
          <div className="d-flex flex-column gap-2">
            {SESSIONS.map((session) => {
              const open = !weekend && isOpen(session, hour);
              return (
                <div key={session.name} className="d-flex align-items-center gap-2">
                  <span className={`session-name ${open ? "fw-semibold" : "text-muted"}`}>{session.name}</span>
                  <div className="session-track">
                    {barsFor(session).map((bar) => (
                      <span
                        key={bar.left}
                        className="session-bar"
                        style={{ left: `${bar.left}%`, width: `${bar.width}%`, background: session.color, opacity: open ? 1 : 0.35 }}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="now-area" aria-hidden="true">
            <div className="now-line" style={{ left: `${(hour / 24) * 100}%` }} />
          </div>
        </div>

        <div className="session-scale d-flex justify-content-between hint num" aria-hidden="true">
          {["00", "06", "12", "18", "24"].map((label) => <span key={label}>{label}</span>)}
        </div>
        <small className="d-block text-muted mt-2">{note}</small>
      </Card.Body>
    </Card>
  );
}
