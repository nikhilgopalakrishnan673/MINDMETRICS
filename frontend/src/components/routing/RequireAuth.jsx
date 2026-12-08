// Wraps the private pages: they need someone logged in, with their trades loaded.
import { Button, Card } from "react-bootstrap";
import { Navigate, Outlet, useLocation } from "react-router";
import { useProfile } from "../../context/ProfileContext.jsx";
import { useTrades } from "../../context/TradesContext.jsx";
import EmptyState from "../common/EmptyState.jsx";

function LoadError({ message, onRetry }) {
  return (
    <Card>
      <Card.Body>
        <EmptyState
          title="Couldn’t load your journal"
          message={message}
          action={<Button onClick={() => onRetry()}>Try again</Button>}
        />
      </Card.Body>
    </Card>
  );
}

export default function RequireAuth() {
  const location = useLocation();
  const { profile, error, retry } = useProfile();
  const trades = useTrades();

  if (error) {
    return <LoadError message={error.message} onRetry={retry} />;
  }
  if (!profile) {
    // Remember where they were going, so login can send them back.
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  // Never show "your journal is empty" before knowing that it is.
  if (trades.status === "loading") {
    return <p className="text-center text-muted py-5" role="status">Loading your trades…</p>;
  }
  if (trades.status === "error") {
    return <LoadError message="Check your connection and try again. Your trades are safe on the server." onRetry={trades.retry} />;
  }
  return <Outlet />;
}
