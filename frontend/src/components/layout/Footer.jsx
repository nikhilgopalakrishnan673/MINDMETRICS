// Site footer: logo and description, then the links and the copyright.
// Shown on every page except Login.
import { Link } from "react-router";
import Brand from "./Brand.jsx";

const LINKS = [
  { route: "terms-and-conditions", label: "Terms & Conditions" },
  { route: "privacy-policy", label: "Privacy Policy" },
  { route: "support", label: "Support" },
];

export default function Footer({ route }) {
  return (
    <footer className="site-footer">
      <div className="page-container">
        <div className="py-4">
          <Link className="footer-brand d-inline-block fs-5" to="/" aria-label="MIND METRICS, home">
            <Brand />
          </Link>
          <p className="site-footer-text mt-2 col-md-8 col-lg-5">
            A personal trading journal for logging trades and tracking P&amp;L, win rate and profit factor. Your data is saved to your account.
          </p>
        </div>

        <div className="site-footer-line d-flex flex-wrap align-items-center justify-content-between column-gap-4 py-2">
          <nav className="d-flex flex-wrap column-gap-4" aria-label="Footer">
            {LINKS.map((item) => (
              <Link
                key={item.route}
                className="py-2"
                to={`/${item.route}`}
                aria-current={route === item.route ? "page" : undefined}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <p className="site-footer-text small py-2">© {new Date().getFullYear()} MIND METRICS</p>
        </div>
      </div>
    </footer>
  );
}
