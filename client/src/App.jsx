// App shell: shared state providers, the header, and the page for the current URL.
import { useEffect } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router";
import Footer from "./components/layout/Footer.jsx";
import Navbar from "./components/layout/Navbar.jsx";
import RequireAuth from "./components/routing/RequireAuth.jsx";
import { ProfileProvider, useProfile } from "./context/ProfileContext.jsx";
import { ToastProvider } from "./context/ToastContext.jsx";
import { TradePanelProvider } from "./context/TradePanelContext.jsx";
import { TradesProvider } from "./context/TradesContext.jsx";
import DailyStatsPage from "./pages/DailyStatsPage.jsx";
import DashboardPage from "./pages/DashboardPage.jsx";
import HomePage from "./pages/HomePage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import PrivacyPage from "./pages/PrivacyPage.jsx";
import SupportPage from "./pages/SupportPage.jsx";
import TermsPage from "./pages/TermsPage.jsx";
import TradeLogPage from "./pages/TradeLogPage.jsx";

const BARE_ROUTES = ["login", "register"]; // no header or footer

function Layout() {
  const { pathname } = useLocation();
  const route = pathname.split("/")[1] || "home";
  const bare = BARE_ROUTES.includes(route);
  const { loading } = useProfile();

  // Start each page at the top.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [route]);

  // Wait to learn who is signed in, so pages never flash the wrong state.
  if (loading) return <div className="grid min-h-dvh place-items-center text-muted" role="status">Loading…</div>;

  return (
    <div className="flex min-h-dvh flex-col">
      {!bare && <Navbar route={route} />}
      <main className="gutter mx-auto w-full max-w-page flex-1 pt-6 pb-16 sm:pt-8 2xl:max-w-page-wide">
        <Routes>
          <Route element={<RequireAuth />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/daily-stats" element={<DailyStatsPage />} />
            <Route path="/trade-log" element={<TradeLogPage />} />
          </Route>
          <Route path="/support" element={<SupportPage />} />
          <Route path="/login" element={<LoginPage key="login" />} />
          <Route path="/register" element={<LoginPage key="register" mode="register" />} />
          <Route path="/terms-and-conditions" element={<TermsPage />} />
          <Route path="/privacy-policy" element={<PrivacyPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      {!bare && <Footer route={route} />}
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <ProfileProvider>
        <TradesProvider>
          <TradePanelProvider>
            <Layout />
          </TradePanelProvider>
        </TradesProvider>
      </ProfileProvider>
    </ToastProvider>
  );
}
