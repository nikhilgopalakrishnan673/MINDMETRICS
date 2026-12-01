// Holds the trader's trades and the statistics calculated from them.
// Components read data with useTrades(); they never talk to the server directly.
import { summarize } from "@mm/shared/utils/stats.js";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, useCallback, useContext, useMemo } from "react";
import * as api from "../api/endpoints.js";
import { useProfile } from "./ProfileContext.jsx";

const TradesContext = createContext(null);
const NO_TRADES = [];

export function TradesProvider({ children }) {
  const { profile } = useProfile();
  const queryClient = useQueryClient();
  const userId = profile?.id;
  const queryKey = useMemo(() => ["trades", userId], [userId]);
  const query = useQuery({ queryKey, queryFn: api.fetchAllTrades, enabled: !!userId });

  const trades = (userId && query.data) || NO_TRADES;
  // "loading" | "error" | "ready"
  const status = !userId || query.data ? "ready" : query.isError ? "error" : "loading";

  // Each action saves first and updates the screen only if saving worked,
  // so what you see always matches what is stored.
  const save = useCallback(
    async (action, apply) => {
      try {
        const result = await action();
        await queryClient.cancelQueries({ queryKey }); // an older in-flight load must not overwrite this
        queryClient.setQueryData(queryKey, (current = []) => apply(current, result));
        return result;
      } catch (error) {
        // The trade may have been changed or deleted somewhere else.
        if (error.status === 404) queryClient.invalidateQueries({ queryKey });
        throw error;
      }
    },
    [queryClient, queryKey],
  );

  const addTrade = useCallback(
    (values) => save(() => api.createTrade(values), (current, trade) => [...current, trade]),
    [save],
  );
  const editTrade = useCallback(
    (id, values) => save(() => api.updateTrade(id, values), (current, trade) => current.map((t) => (t.id === id ? trade : t))),
    [save],
  );
  const removeTrade = useCallback(
    (id) => save(() => api.deleteTrade(id), (current) => current.filter((t) => t.id !== id)),
    [save],
  );

  const stats = useMemo(() => summarize(trades), [trades]);

  const value = useMemo(
    () => ({ trades, stats, status, retry: query.refetch, addTrade, editTrade, removeTrade }),
    [trades, stats, status, query.refetch, addTrade, editTrade, removeTrade],
  );

  return <TradesContext.Provider value={value}>{children}</TradesContext.Provider>;
}

export function useTrades() {
  const context = useContext(TradesContext);
  if (!context) throw new Error("useTrades must be used inside <TradesProvider>");
  return context;
}
