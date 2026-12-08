// One trade, read only, with Edit and Delete.
import { useState } from "react";
import { Button } from "react-bootstrap";
import { useToast } from "../../context/ToastContext.jsx";
import { useTrades } from "../../context/TradesContext.jsx";
import { useTradeImages } from "../../hooks/useTradeImages.js";
import { formatLongDate } from "../../rules/utils/dates.js";
import { formatMoney, orDash, pnlClass } from "../../utils/format.js";
import PairLabel from "../common/PairLabel.jsx";
import Pill from "../common/Pill.jsx";
import SidePanel from "../common/SidePanel.jsx";
import Tags from "../common/Tags.jsx";
import PhotoGrid from "./PhotoGrid.jsx";

function DetailRow({ label, children }) {
  return (
    <div className="detail-row">
      <span className="label flex-shrink-0">{label}</span>
      <div className="min-w-0 text-end">{children}</div>
    </div>
  );
}

export default function TradeDetails({ tradeId, onClose, onEdit }) {
  const { trades, removeTrade } = useTrades();
  const { showToast } = useToast();
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const trade = trades.find((item) => item.id === tradeId);
  const photos = useTradeImages(trade?.id);

  if (!trade) {
    return (
      <SidePanel title="Trade details" onClose={onClose}>
        <p className="text-muted">This trade no longer exists.</p>
      </SidePanel>
    );
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      await removeTrade(trade.id);
      showToast(`Deleted ${trade.pair} ${trade.type}`);
      onClose();
    } catch (error) {
      setDeleting(false);
      showToast(error.message, "error");
    }
  }

  // Deleting takes two clicks, so it can't happen by accident.
  let footer;
  if (confirmingDelete) {
    footer = (
      <>
        <Button variant="light" onClick={() => setConfirmingDelete(false)} disabled={deleting}>Keep trade</Button>
        <Button variant="danger" onClick={handleDelete} disabled={deleting}>
          {deleting ? "Deleting…" : "Delete permanently"}
        </Button>
      </>
    );
  } else {
    footer = (
      <>
        <Button variant="light" className="text-danger me-sm-auto" onClick={() => setConfirmingDelete(true)}>Delete</Button>
        <Button variant="primary" onClick={onEdit}>Edit trade</Button>
      </>
    );
  }

  return (
    <SidePanel title="Trade details" onClose={onClose} footer={footer}>
      {confirmingDelete && (
        <p className="alert alert-danger small mb-0" role="alert">
          Delete this trade? It is removed from your journal and every statistic. This can't be undone.
        </p>
      )}

      <div className="d-flex justify-content-between align-items-start gap-3">
        <div className="min-w-0">
          <div className="fs-5 fw-semibold"><PairLabel pair={trade.pair} /></div>
          <div className="text-muted">{formatLongDate(trade.date)}</div>
        </div>
        <div className="text-end">
          <div className={`num fs-4 fw-semibold ${pnlClass(trade.pnl)}`}>{formatMoney(trade.pnl)}</div>
          {trade.result === "RUNNING" && <div className="hint">unrealised</div>}
        </div>
      </div>

      <div className="d-flex flex-wrap gap-2">
        <Pill value={trade.type} />
        <Pill value={trade.result} />
      </div>

      <div className="border-top">
        <DetailRow label="Entry method">{orDash(trade.entryMethod)}</DetailRow>
        <DetailRow label="Risk level">{orDash(trade.riskLevel)}</DetailRow>
        <DetailRow label="RR ratio"><span className="num">{orDash(trade.rrRatio)}</span></DetailRow>
        <DetailRow label="Max RR"><span className="num">{orDash(trade.maxRr)}</span></DetailRow>
        <DetailRow label="Market conditions"><Tags items={trade.marketConditions} /></DetailRow>
        <DetailRow label="Positive confluences"><Tags items={trade.positiveConfluences} /></DetailRow>
        <DetailRow label="Negative confluences"><Tags items={trade.negativeConfluences} /></DetailRow>
      </div>

      <div>
        <div className="label mb-2">Trade notes</div>
        <p className="text-muted" style={{ whiteSpace: "pre-wrap" }}>{trade.notes || "No notes."}</p>
      </div>

      {photos.images.length > 0 && (
        <div>
          <div className="label mb-2">Photos</div>
          <PhotoGrid photos={photos.images} />
        </div>
      )}
      {photos.error && <p className="hint">Photos couldn’t be loaded.</p>}
    </SidePanel>
  );
}
