// The logged-in trader's trades, and the statistics calculated from them.
// Components read them with useTrades(); they never talk to the server directly.
//
// The screen changes only AFTER the server has saved, so what you see is what is stored.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import * as api from "../api/endpoints.js";
import { summarize } from "../rules/utils/stats.js";
import { useProfile } from "./ProfileContext.jsx";

const TradesContext = createContext(null);
const NO_TRADES = [];

// What we have loaded, and whose it is. status is "ready" or "error".
const NOTHING_LOADED = { userId: null, trades: NO_TRADES, status: "loading" };

export function TradesProvider({ children }) {
  const { profile } = useProfile();
  const userId = profile?.id;
  const [loaded, setLoaded] = useState(NOTHING_LOADED);

  // Goes up with every load or save, so an older, slower load can't overwrite newer data.
  const latestRequest = useRef(0);

  const loadTrades = useCallback(async () => {
    if (!userId) return;
    latestRequest.current += 1;
    const thisRequest = latestRequest.current;

    try {
      const trades = await api.fetchAllTrades();
      if (thisRequest === latestRequest.current) {
        setLoaded({ userId, trades, status: "ready" });
      }
    } catch {
      if (thisRequest !== latestRequest.current) return;

      setLoaded((current) => {
        // A failed refresh keeps the trades already on screen.
        const alreadyShowing = current.userId === userId && current.status === "ready";
        if (alreadyShowing) return current;
        return { userId, trades: NO_TRADES, status: "error" };
      });
    }
  }, [userId]);

  // Load when someone logs in, and refresh when this tab is returned to.
  useEffect(() => {
    if (!userId) {
      setLoaded(NOTHING_LOADED); // forget the previous account's trades
      return;
    }
    loadTrades();
    window.addEventListener("focus", loadTrades);
    return () => window.removeEventListener("focus", loadTrades);
  }, [userId, loadTrades]);

  // Only ever show trades that belong to the person logged in now.
  const isCurrentUser = loaded.userId === userId;
  const trades = userId && isCurrentUser ? loaded.trades : NO_TRADES;

  let status = "ready"; // logged out: nothing to wait for
  if (userId) {
    status = isCurrentUser ? loaded.status : "loading";
  }

  /**
   * Runs a save on the server, then applies the same change to the list on screen.
   * @param {() => Promise} action  the server request
   * @param {(trades, result) => trades} apply  returns the new list
   */
  const save = useCallback(
    async (action, apply) => {
      try {
        const result = await action();
        latestRequest.current += 1; // loads that started earlier are now out of date

        setLoaded((current) => {
          if (current.userId !== userId || current.status !== "ready") return current;
          return { ...current, trades: apply(current.trades, result) };
        });
        if (status !== "ready") {
          loadTrades(); // the list wasn't loaded yet, so fetch it including this change
        }
        return result;
      } catch (error) {
        // The trade may have been deleted somewhere else, so reload the list.
        if (error.status === 404) loadTrades();
        throw error;
      }
    },
    [userId, status, loadTrades],
  );

  const addTrade = useCallback(
    (values) => {
      const action = () => api.createTrade(values);
      const apply = (list, trade) => [...list, trade];
      return save(action, apply);
    },
    [save],
  );

  const editTrade = useCallback(
    (id, values) => {
      const action = () => api.updateTrade(id, values);
      const apply = (list, updated) => list.map((trade) => (trade.id === id ? updated : trade));
      return save(action, apply);
    },
    [save],
  );

  const removeTrade = useCallback(
    (id) => {
      const action = () => api.deleteTrade(id);
      const apply = (list) => list.filter((trade) => trade.id !== id);
      return save(action, apply);
    },
    [save],
  );

  // Recalculated only when the trades change.
  const stats = useMemo(() => summarize(trades), [trades]);

  const value = useMemo(
    () => ({ trades, stats, status, retry: loadTrades, addTrade, editTrade, removeTrade }),
    [trades, stats, status, loadTrades, addTrade, editTrade, removeTrade],
  );

  return <TradesContext.Provider value={value}>{children}</TradesContext.Provider>;
}

export function useTrades() {
  const context = useContext(TradesContext);
  if (!context) throw new Error("useTrades must be used inside <TradesProvider>");
  return context;
}
