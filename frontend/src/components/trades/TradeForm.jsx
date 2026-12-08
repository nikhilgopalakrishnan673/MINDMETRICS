// The "Log a trade" and "Edit trade" panel. The fields match the Notion "Trades Journal" columns, plus P&L ($).
import { useState } from "react";
import { Button, Col, Form, Row } from "react-bootstrap";
import { useToast } from "../../context/ToastContext.jsx";
import { useTrades } from "../../context/TradesContext.jsx";
import { useCustomOptions } from "../../hooks/useCustomOptions.js";
import { useTradeImages } from "../../hooks/useTradeImages.js";
import { MARKET_CONDITIONS, RESULTS, TRADE_TYPES } from "../../rules/constants/journalOptions.js";
import { todayISO } from "../../rules/utils/dates.js";
import { emptyTradeForm, parseAmount, tradeToForm, validateTradeForm } from "../../rules/utils/trade.js";
import Field from "../common/Field.jsx";
import SidePanel from "../common/SidePanel.jsx";
import { AddOptionChip, ChipGroup, SegmentedControl } from "./OptionChips.jsx";
import PairPicker from "./PairPicker.jsx";
import PhotoField from "./PhotoField.jsx";

/**
 * Pass `tradeId` to edit a trade. Without it a new trade is logged,
 * optionally starting with some values filled in (`defaults`, for example { pair: "EUR/USD" }).
 */
export default function TradeForm({ tradeId, defaults, onClose }) {
  const { trades, addTrade, editTrade } = useTrades();
  const { showToast } = useToast();
  const options = useCustomOptions();
  const existing = tradeId ? trades.find((trade) => trade.id === tradeId) : null;
  const photos = useTradeImages(existing?.id);

  // What is in the boxes, any error messages, and whether a save is running.
  const [form, setForm] = useState(() => (existing ? tradeToForm(existing) : emptyTradeForm(defaults)));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  // Photo changes wait for Save, so Cancel leaves the trade as it was.
  const [newPhotos, setNewPhotos] = useState([]);
  const [removedPhotoIds, setRemovedPhotoIds] = useState([]);

  /** Changes one field and clears its error message. */
  function setField(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => {
      const remaining = { ...current };
      delete remaining[field];
      delete remaining.form;
      return remaining;
    });
  }

  /** Saves a new custom option and selects it. Returns an error message if that failed. */
  async function addCustomOption(key, field, text) {
    let value = text;
    if (key === "risk") {
      const percent = parseAmount(text.replace("%", ""));
      if (!(percent > 0 && percent <= 100)) return "Enter a number between 0 and 100.";
      value = `${+percent.toFixed(2)}%`;
    }

    try {
      const saved = await options.addOption(key, value);
      setForm((current) => {
        const selected = current[field];
        if (!Array.isArray(selected)) return { ...current, [field]: saved };
        return { ...current, [field]: [...new Set([...selected, saved])] };
      });
    } catch (error) {
      return error.message;
    }
  }

  async function removeCustomOption(key, field, value) {
    try {
      await options.removeOption(key, value);
    } catch (error) {
      showToast(error.message, "error");
      return;
    }

    // Unselect it too.
    setForm((current) => {
      const selected = current[field];
      if (Array.isArray(selected)) return { ...current, [field]: selected.filter((item) => item !== value) };
      if (selected === value) return { ...current, [field]: options.optionsFor(key)[0] };
      return current;
    });
  }

  /** Everything ChipGroup needs for a list the trader can add to. */
  function customChips(key, field) {
    return {
      options: options.optionsFor(key),
      value: form[field],
      onChange: (value) => setField(field, value),
      isRemovable: (value) => options.isCustom(key, value),
      onRemove: (value) => removeCustomOption(key, field, value),
      addControl: <AddOptionChip optionKey={key} onAdd={(text) => addCustomOption(key, field, text)} />,
    };
  }

  async function handleSave() {
    if (saving) return;

    const check = validateTradeForm(form, { existingTrades: trades, editingId: tradeId });
    if (!check.values) {
      setErrors(check.errors);
      return;
    }

    setSaving(true);
    try {
      const trade = existing ? await editTrade(tradeId, check.values) : await addTrade(check.values);
      const saved = `${existing ? "Updated" : "Saved"} ${trade.pair} ${trade.type}`;

      // The trade is stored at this point, so a photo problem is reported without losing it.
      const problem = await photos.apply(trade.id, { add: newPhotos, remove: removedPhotoIds });
      if (problem) {
        showToast(`${saved}, but a photo change failed: ${problem}`, "error");
      } else {
        showToast(saved);
      }
      onClose();
    } catch (error) {
      setErrors(error.fields ?? {}); // the server's messages, under their fields
      showToast(error.message, "error");
      setSaving(false);
    }
  }

  if (tradeId && !existing) {
    return (
      <SidePanel title="Edit trade" onClose={onClose}>
        <p className="text-muted">This trade no longer exists. It may have been deleted.</p>
      </SidePanel>
    );
  }

  const isBreakeven = form.result === "BREAKEVEN";
  let saveLabel = existing ? "Save changes" : "Save trade";
  if (saving) saveLabel = "Saving…";

  const pnlHint = isBreakeven
    ? "Breakeven trades are saved with $0."
    : "Use a minus sign for losses. For running trades, enter the current floating P&L, or leave it blank to save $0.";

  const footer = (
    <>
      <Button variant="light" onClick={onClose}>Cancel</Button>
      <Button variant="primary" onClick={handleSave} disabled={saving}>{saveLabel}</Button>
    </>
  );

  return (
    <SidePanel title={existing ? "Edit trade" : "Log a trade"} onClose={onClose} footer={footer}>
      {errors.form && <p className="alert alert-danger small mb-0" role="alert">{errors.form}</p>}

      <Row className="g-3">
        <Col xs={12} sm={6}>
          <Field label="Pair" error={errors.pair}>
            <PairPicker value={form.pair} onChange={(value) => setField("pair", value)} invalid={Boolean(errors.pair)} />
          </Field>
        </Col>
        <Col xs={12} sm={6}>
          <Field label="Trade date" htmlFor="trade-date" error={errors.date}>
            <Form.Control id="trade-date" type="date" max={todayISO()} isInvalid={Boolean(errors.date)}
              value={form.date} onChange={(event) => setField("date", event.target.value)} />
          </Field>
        </Col>
      </Row>

      <Field label="Trade type" error={errors.type}>
        <SegmentedControl options={TRADE_TYPES} value={form.type} onChange={(value) => setField("type", value)} />
      </Field>
      <Field label="Entry method" error={errors.entryMethod}>
        <ChipGroup {...customChips("entry", "entryMethod")} />
      </Field>
      <Field label="Market conditions">
        <ChipGroup options={MARKET_CONDITIONS} value={form.marketConditions} onChange={(value) => setField("marketConditions", value)} />
      </Field>
      <Field label="Positive confluences">
        <ChipGroup {...customChips("pos", "positiveConfluences")} />
      </Field>
      <Field label="Negative confluences">
        <ChipGroup {...customChips("neg", "negativeConfluences")} />
      </Field>
      <Field label="Risk level" error={errors.riskLevel} hint="Your custom options are saved to your account and show up every time you log a trade.">
        <ChipGroup {...customChips("risk", "riskLevel")} />
      </Field>

      <Row className="g-3">
        <Col xs={6}>
          <Field label="RR ratio" htmlFor="rr-ratio" error={errors.rrRatio}>
            <Form.Control id="rr-ratio" className="num" inputMode="decimal" placeholder="2.4" isInvalid={Boolean(errors.rrRatio)}
              value={form.rrRatio} onChange={(event) => setField("rrRatio", event.target.value)} />
          </Field>
        </Col>
        <Col xs={6}>
          <Field label="Max RR" htmlFor="max-rr" error={errors.maxRr}>
            <Form.Control id="max-rr" className="num" inputMode="decimal" placeholder="2" isInvalid={Boolean(errors.maxRr)}
              value={form.maxRr} onChange={(event) => setField("maxRr", event.target.value)} />
          </Field>
        </Col>
      </Row>

      <Field label="Result" error={errors.result}>
        <SegmentedControl grid options={RESULTS} value={form.result} onChange={(value) => setField("result", value)} />
      </Field>
      <Field label="P&L ($)" htmlFor="pnl" error={errors.pnl} hint={pnlHint}>
        <Form.Control id="pnl" className="num" inputMode="decimal" placeholder="e.g. 240 or -100" isInvalid={Boolean(errors.pnl)}
          disabled={isBreakeven} value={isBreakeven ? "0" : form.pnl} onChange={(event) => setField("pnl", event.target.value)} />
      </Field>
      <Field label="Trade notes" htmlFor="notes" error={errors.notes}>
        <Form.Control id="notes" as="textarea" rows={3} isInvalid={Boolean(errors.notes)}
          placeholder="What did you see? What would you repeat?" value={form.notes} onChange={(event) => setField("notes", event.target.value)} />
      </Field>

      <PhotoField
        saved={photos.images.filter((image) => !removedPhotoIds.includes(image.id))}
        added={newPhotos}
        onAdd={(files) => setNewPhotos((current) => [...current, ...files])}
        onRemoveSaved={(id) => setRemovedPhotoIds((current) => [...current, id])}
        onRemoveAdded={(file) => setNewPhotos((current) => current.filter((item) => item !== file))}
      />
    </SidePanel>
  );
}
