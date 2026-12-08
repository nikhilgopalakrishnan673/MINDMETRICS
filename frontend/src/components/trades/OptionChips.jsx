// The button groups in the trade form: Buy/Sell, Result, and the round "chips".
import { useRef, useState } from "react";
import { Form } from "react-bootstrap";
import { CUSTOM_OPTION_COPY } from "../../rules/constants/journalOptions.js";
import { MAX_OPTION_LENGTH } from "../../rules/utils/validation.js";

// Text colour of a selected button.
const TONE = {
  BUY: "tone-profit",
  PROFIT: "tone-profit",
  SELL: "tone-loss",
  LOSS: "tone-loss",
  BREAKEVEN: "tone-even",
  RUNNING: "tone-running",
};

/** Pick one of a few fixed values. `grid` wraps four values into two rows on narrow screens. */
export function SegmentedControl({ options, value, onChange, grid = false }) {
  return (
    <div className={`segmented ${grid ? "segmented-grid" : ""}`} role="group">
      {options.map((option) => (
        <button
          key={option}
          type="button"
          className={`segment ${TONE[option] ?? ""}`}
          aria-pressed={option === value}
          onClick={() => onChange(option)}
        >
          {option}
        </button>
      ))}
    </div>
  );
}

/**
 * Toggle chips. When `value` is a list, any number can be selected; when it is text, only one.
 * Chips the trader added themselves also get a ✕ button.
 */
export function ChipGroup({ options, value, onChange, isRemovable, onRemove, addControl }) {
  const multiple = Array.isArray(value);

  function isSelected(option) {
    if (multiple) return value.includes(option);
    return value === option;
  }

  function toggle(option) {
    if (!multiple) {
      onChange(option);
    } else if (isSelected(option)) {
      onChange(value.filter((item) => item !== option));
    } else {
      onChange([...value, option]);
    }
  }

  function chip(option) {
    return (
      <button type="button" className="chip chip-small" aria-pressed={isSelected(option)} onClick={() => toggle(option)}>
        {option}
      </button>
    );
  }

  return (
    <div className="d-flex flex-wrap gap-2" role="group">
      {options.map((option) => {
        if (!isRemovable?.(option)) {
          return <span key={option} className="d-inline-flex">{chip(option)}</span>;
        }
        return (
          <span key={option} className="chip-with-remove">
            {chip(option)}
            <button type="button" className="chip chip-small" aria-label={`Remove ${option}`} title="Remove" onClick={() => onRemove(option)}>
              ✕
            </button>
          </span>
        );
      })}
      {addControl}
    </div>
  );
}

/**
 * A "+ Custom …" chip that turns into a text box. Enter or clicking away adds it; Esc cancels.
 * `onAdd(text)` returns an error message to show, or nothing when it worked.
 */
export function AddOptionChip({ optionKey, onAdd }) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const copy = CUSTOM_OPTION_COPY[optionKey];
  // Enter and clicking away can both happen while a save is still on its way.
  const saving = useRef(false);

  async function finish(keep) {
    if (saving.current) return;

    if (keep && text.trim()) {
      saving.current = true;
      const problem = await onAdd(text.trim().replace(/\s+/g, " "));
      saving.current = false;
      if (problem) {
        setError(problem);
        return;
      }
    }
    setEditing(false);
    setText("");
    setError("");
  }

  function handleKey(event) {
    if (event.key === "Enter") {
      event.preventDefault();
      finish(true);
    }
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation(); // keep the side panel open
      finish(false);
    }
  }

  if (!editing) {
    return (
      <button type="button" className="chip chip-small chip-add" onClick={() => setEditing(true)}>
        + {copy.label}
      </button>
    );
  }

  return (
    <span className="d-inline-flex flex-column gap-1">
      <Form.Control
        autoFocus
        size="sm"
        className="chip-input"
        maxLength={MAX_OPTION_LENGTH}
        placeholder={copy.placeholder}
        aria-label={copy.label}
        inputMode={optionKey === "risk" ? "decimal" : undefined}
        isInvalid={Boolean(error)}
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          setError("");
        }}
        onBlur={() => finish(true)}
        onKeyDown={handleKey}
      />
      {error && <span className="small text-danger">{error}</span>}
    </span>
  );
}
