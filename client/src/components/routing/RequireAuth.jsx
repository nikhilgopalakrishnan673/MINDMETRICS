// Pages behind this need a signed-in trader and their trades loaded.
import { Navigate, Outlet, useLocation } from "react-router";
import { useProfile } from "../../context/ProfileContext.jsx";
import { useTrades } from "../../context/TradesContext.jsx";
import EmptyState from "../common/EmptyState.jsx";

function LoadError({ message, onRetry }) {
  return (
    <section className="card">
      <EmptyState
        title="Couldn’t load your journal"
        message={message}
        action={<button className="btn btn-primary" type="button" onClick={() => onRetry()}>Try again</button>}
      />
    </section>
  );
}

export default function RequireAuth() {
  const location = useLocation();
  const { profile, error, retry } = useProfile();
  const trades = useTrades();

  if (error) return <LoadError message={error.message} onRetry={retry} />;
  if (!profile) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  // Never show "your journal is empty" before knowing that it is.
  if (trades.status === "loading") return <p className="py-14 text-center text-muted" role="status">Loading your trades…</p>;
  if (trades.status === "error") {
    return <LoadError message="Check your connection and try again. Your trades are safe on the server." onRetry={trades.retry} />;
  }
  return <Outlet />;
}
