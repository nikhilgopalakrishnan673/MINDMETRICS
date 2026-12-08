// The trader's own entry methods, confluences and risk levels, saved to their account.
// `key` is "entry", "pos", "neg" or "risk".
import { useEffect, useState } from "react";
import * as api from "../api/endpoints.js";
import { DEFAULT_OPTIONS } from "../rules/constants/journalOptions.js";

export function useCustomOptions() {
  const [saved, setSaved] = useState([]); // [{ id, kind, value }]

  // Load once, when the trade form opens.
  useEffect(() => {
    let stillOpen = true;

    api
      .fetchOptions()
      .then((options) => {
        if (stillOpen) setSaved(options);
      })
      .catch(() => {
        // The built-in options still work, so a failed load isn't shown as an error.
      });

    return () => {
      stillOpen = false;
    };
  }, []);

  /** The names the trader added to one list. */
  function customValues(key) {
    return saved.filter((option) => option.kind === key).map((option) => option.value);
  }

  /** The built-in options followed by the trader's own. */
  function optionsFor(key) {
    return [...DEFAULT_OPTIONS[key], ...customValues(key)];
  }

  /** True for options the trader may remove. */
  function isCustom(key, value) {
    return customValues(key).includes(value);
  }

  /** Saves a new option and returns its name. An existing name is reused. */
  async function addOption(key, value) {
    const existing = optionsFor(key).find((name) => name.toLowerCase() === value.toLowerCase());
    if (existing) return existing;

    const option = await api.createOption({ kind: key, value });
    if (option.id) {
      setSaved((current) => [...current.filter((item) => item.id !== option.id), option]);
    }
    return option.value;
  }

  async function removeOption(key, value) {
    const option = saved.find((item) => item.kind === key && item.value === value);
    if (!option) return;

    await api.deleteOption(option.id);
    setSaved((current) => current.filter((item) => item.id !== option.id));
  }

  return { optionsFor, isCustom, addOption, removeOption };
}
