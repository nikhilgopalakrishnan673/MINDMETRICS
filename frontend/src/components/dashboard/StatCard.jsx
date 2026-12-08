import { Card } from "react-bootstrap";
import Ring from "../charts/Ring.jsx";

/** A dashboard card: label, big value, optional ring or extra content, and a footnote. */
export default function StatCard({ label, value, valueClass = "", ring, children, foot }) {
  const hasRing = ring !== undefined;

  return (
    <Card className="h-100">
      <Card.Body>
        <div className="d-flex justify-content-between align-items-center gap-2">
          <div className="min-w-0">
            <div className="label">{label}</div>
            {value !== undefined && <div className={`stat-value num ${valueClass}`}>{value}</div>}
          </div>
          {hasRing && <Ring percent={ring} />}
        </div>
        {children}
        {foot && <small className="stat-foot">{foot}</small>}
      </Card.Body>
    </Card>
  );
}
