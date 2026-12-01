// The trader's own entry methods, confluences and risk levels, saved to their account.
import { DEFAULT_OPTIONS } from "@mm/shared/constants/journalOptions.js";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import * as api from "../api/endpoints.js";
import { useProfile } from "../context/ProfileContext.jsx";

const NONE = [];

export function useCustomOptions() {
  const { profile } = useProfile();
  const queryClient = useQueryClient();
  const queryKey = useMemo(() => ["options", profile?.id], [profile?.id]);
  const { data: saved = NONE } = useQuery({ queryKey, queryFn: api.fetchOptions, enabled: !!profile });

  const custom = useCallback((key) => saved.filter((o) => o.kind === key).map((o) => o.value), [saved]);

  /** Defaults followed by the trader's own options. */
  const optionsFor = useCallback((key) => [...DEFAULT_OPTIONS[key], ...custom(key)], [custom]);

  /** Adds an option (or returns the existing one with the same name). Rejects if saving fails. */
  const addOption = useCallback(
    async (key, value) => {
      const existing = optionsFor(key).find((o) => o.toLowerCase() === value.toLowerCase());
      if (existing) return existing;
      const option = await api.createOption({ kind: key, value });
      if (option.id) {
        queryClient.setQueryData(queryKey, (current = []) => [...current.filter((o) => o.id !== option.id), option]);
      }
      return option.value;
    },
    [optionsFor, queryClient, queryKey],
  );

  const removeOption = useCallback(
    async (key, value) => {
      const option = saved.find((o) => o.kind === key && o.value === value);
      if (!option) return;
      await api.deleteOption(option.id);
      queryClient.setQueryData(queryKey, (current = []) => current.filter((o) => o.id !== option.id));
    },
    [saved, queryClient, queryKey],
  );

  const isCustom = useCallback((key, value) => custom(key).includes(value), [custom]);

  return { optionsFor, addOption, removeOption, isCustom };
}
