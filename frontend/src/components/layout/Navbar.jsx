// Site header: logo, page links, "Log trade" button and account circle.
// Below 768px the links fold into a menu opened by the menu button.
import { useCallback, useState } from "react";
import { Button, Container, Nav, Navbar } from "react-bootstrap";
import { Link } from "react-router";
import { useProfile } from "../../context/ProfileContext.jsx";
import { useTradePanel } from "../../context/TradePanelContext.jsx";
import { useEscapeKey } from "../../hooks/useEscapeKey.js";
import Brand from "./Brand.jsx";

const NAV_ITEMS = [
  { route: "dashboard", label: "Dashboard" },
  { route: "daily-stats", label: "Daily stats" },
  { route: "trade-log", label: "Trade log" },
  { route: "support", label: "Support" },
];

/** The outline of a person, shown when nobody is logged in. */
function PersonIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <circle cx="7" cy="4.5" r="2.5" stroke="currentColor" strokeWidth="1.4" />
      <path d="M2 12.5c.6-2.3 2.6-3.5 5-3.5s4.4 1.2 5 3.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

export default function SiteHeader({ route }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const { profile } = useProfile();
  const { openNewTrade } = useTradePanel();
  const closeMenu = useCallback(() => setMenuOpen(false), []);

  useEscapeKey(closeMenu, menuOpen);

  const initial = profile?.name?.trim()[0]?.toUpperCase();
  const accountLabel = profile ? `Account: ${profile.name}` : "Log in";

  function logTrade() {
    closeMenu();
    openNewTrade();
  }

  return (
    <Navbar expand="md" sticky="top" className="site-header" expanded={menuOpen} onToggle={setMenuOpen}>
      <Container fluid className="page-container">
        <Navbar.Brand as={Link} to="/" onClick={closeMenu} aria-label="MIND METRICS, home">
          <Brand />
        </Navbar.Brand>

        {/* "order-md-last" moves these to the far right once the links are visible. */}
        <div className="d-flex align-items-center gap-2 ms-auto order-md-last">
          <Button variant="primary" onClick={logTrade}>
            <span>+ Log<span className="d-none d-sm-inline"> trade</span></span>
          </Button>
          <Link to="/login" onClick={closeMenu} className="avatar" title={accountLabel} aria-label={accountLabel}>
            {initial || <PersonIcon />}
          </Link>
          <Navbar.Toggle aria-controls="main-menu" label={menuOpen ? "Close menu" : "Open menu"} />
        </div>

        <Navbar.Collapse id="main-menu">
          <Nav className="ms-md-3 gap-1">
            {NAV_ITEMS.map((item) => (
              <Nav.Link key={item.route} as={Link} to={`/${item.route}`} active={route === item.route} onClick={closeMenu}>
                {item.label}
              </Nav.Link>
            ))}
          </Nav>
        </Navbar.Collapse>
      </Container>
    </Navbar>
  );
}
