// The starting point of the frontend: loads the styles and draws <App /> on the page.
import "@fontsource-variable/rubik/wght.css";
import "@fontsource-variable/rubik/wght-italic.css";
import "bootstrap/dist/css/bootstrap.min.css";
import "./styles/main.css"; // after Bootstrap, so our colours win

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import App from "./App.jsx";

// Links and bookmarks from the earlier version used the URL hash (/#trade-log).
const OLD_ROUTES = ["dashboard", "daily-stats", "trade-log", "support", "login", "terms-and-conditions", "privacy-policy"];
const oldRoute = window.location.hash.slice(1);
if (window.location.pathname === "/" && (OLD_ROUTES.includes(oldRoute) || oldRoute === "home")) {
  window.history.replaceState(null, "", oldRoute === "home" ? "/" : `/${oldRoute}`);
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
