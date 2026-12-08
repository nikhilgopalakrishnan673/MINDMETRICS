// Opens the side panel for logging, editing or viewing a trade from anywhere in the app.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import TradeDetails from "../components/trades/TradeDetails.jsx";
import TradeForm from "../components/trades/TradeForm.jsx";
import { useProfile } from "./ProfileContext.jsx";

const TradePanelContext = createContext(null);

export function TradePanelProvider({ children }) {
  // null | { mode: "new", defaults } | { mode: "edit", tradeId } | { mode: "details", tradeId }
  const [panel, setPanel] = useState(null);
  const { profile } = useProfile();
  const navigate = useNavigate();
  const signedIn = !!profile;

  // A panel left open must not survive a logout or an expired session.
  useEffect(() => {
    if (!signedIn) setPanel(null);
  }, [signedIn]);

  const openNewTrade = useCallback(
    (defaults = {}) => (signedIn ? setPanel({ mode: "new", defaults }) : navigate("/login")),
    [signedIn, navigate],
  );
  const openEditTrade = useCallback((tradeId) => setPanel({ mode: "edit", tradeId }), []);
  const openTradeDetails = useCallback((tradeId) => setPanel({ mode: "details", tradeId }), []);
  const closePanel = useCallback(() => setPanel(null), []);

  const value = useMemo(
    () => ({ openNewTrade, openEditTrade, openTradeDetails, closePanel }),
    [openNewTrade, openEditTrade, openTradeDetails, closePanel],
  );

  return (
    <TradePanelContext.Provider value={value}>
      {children}
      {signedIn && panel?.mode === "new" && <TradeForm key="new" defaults={panel.defaults} onClose={closePanel} />}
      {signedIn && panel?.mode === "edit" && <TradeForm key={panel.tradeId} tradeId={panel.tradeId} onClose={closePanel} />}
      {signedIn && panel?.mode === "details" && (
        <TradeDetails tradeId={panel.tradeId} onClose={closePanel} onEdit={() => openEditTrade(panel.tradeId)} />
      )}
    </TradePanelContext.Provider>
  );
}

export function useTradePanel() {
  const context = useContext(TradePanelContext);
  if (!context) throw new Error("useTradePanel must be used inside <TradePanelProvider>");
  return context;
}
