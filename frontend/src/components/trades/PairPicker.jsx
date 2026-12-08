// Choose a trading pair from a searchable, grouped drop-down list.
import { useState } from "react";
import { Dropdown, Form } from "react-bootstrap";
import { INDICES, PAIR_GROUPS } from "../../rules/constants/pairs.js";
import { strongCurrency } from "../../utils/flags.js";
import PairLabel from "../common/PairLabel.jsx";

/** Upper case without spaces, so "eur usd" matches "EUR/USD". */
function tidy(text) {
  return text.trim().toUpperCase().replace(/\s+/g, "");
}

function matches(pair, search) {
  if (!search) return true;

  const withoutSlash = pair.replace("/", "").includes(search.replace("/", ""));
  const indexName = tidy(INDICES[pair] ?? "").includes(search);
  return withoutSlash || pair.includes(search) || indexName;
}

/** The groups that still have matching pairs, as [groupName, pairs]. */
function filterGroups(search) {
  const groups = [];
  for (const [groupName, pairs] of Object.entries(PAIR_GROUPS)) {
    const found = pairs.filter((pair) => matches(pair, search));
    if (found.length > 0) groups.push([groupName, found]);
  }
  return groups;
}

export default function PairPicker({ value, onChange, invalid }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const groups = filterGroups(tidy(search));

  function toggle(nextOpen) {
    if (nextOpen) setSearch("");
    setOpen(nextOpen);
  }

  function choose(pair) {
    onChange(pair);
    setOpen(false);
  }

  function handleSearchKey(event) {
    // Enter picks the first match.
    if (event.key === "Enter") {
      event.preventDefault();
      const first = groups[0]?.[1][0];
      if (first) choose(first);
    }
    // Esc closes only this list, not the whole side panel.
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
    }
  }

  return (
    <Dropdown show={open} onToggle={toggle}>
      <Dropdown.Toggle as="button" type="button" id="pair" className={`form-control pair-toggle ${invalid ? "is-invalid" : ""}`}>
        <PairLabel pair={value} bold />
      </Dropdown.Toggle>

      <Dropdown.Menu className="pair-menu">
        {open && (
          <>
            <Form.Control
              autoFocus
              autoComplete="off"
              placeholder="Search, e.g. GBP or EURJPY"
              aria-label="Search pairs"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              onKeyDown={handleSearchKey}
            />
            <div className="pair-list mt-2">
              {groups.length === 0 && <div className="text-center text-muted py-3">No pair matches “{search.trim()}”</div>}
              {groups.map(([groupName, pairs]) => (
                <div key={groupName}>
                  <Dropdown.Header className="px-2">{groupName}</Dropdown.Header>
                  {pairs.map((pair) => (
                    <Dropdown.Item key={pair} as="button" type="button" className="px-2" active={pair === value} onClick={() => choose(pair)}>
                      <PairLabel pair={pair} />
                      <span className="ms-auto hint">{INDICES[pair] ?? strongCurrency(pair)}</span>
                    </Dropdown.Item>
                  ))}
                </div>
              ))}
            </div>
          </>
        )}
      </Dropdown.Menu>
    </Dropdown>
  );
}
