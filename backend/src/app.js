// Builds the Express app: security settings first, then the routes, then error handling.
// The order matters, because Express runs these from top to bottom for every request.
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { HttpError } from "./lib/errors.js";
import { requireAuth } from "./middleware/auth.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { checkOrigin } from "./middleware/security.js";
import authRoutes from "./routes/auth.js";
import optionRoutes from "./routes/options.js";
import profileRoutes from "./routes/profile.js";
import statsRoutes from "./routes/stats.js";
import supportRoutes from "./routes/support.js";
import tradeRoutes from "./routes/trades.js";

// Where `npm run build` puts the frontend.
const sourceFolder = path.dirname(fileURLToPath(import.meta.url));
const frontendBuild = path.join(sourceFolder, "../../frontend/dist");

export function createApp(config) {
  const app = express();
  app.set("trust proxy", config.trustProxy);

  // helmet adds security headers. Images may come from this server, or be local previews (data:, blob:).
  const imageSources = ["'self'", "data:", "blob:"];
  app.use(helmet({ contentSecurityPolicy: { directives: { imgSrc: imageSources } } }));

  // cors says which websites may call the API from a browser.
  app.use(cors({ origin: config.clientOrigins, credentials: true }));

  // Turn JSON bodies into req.body, and the Cookie header into req.cookies.
  app.use(express.json({ limit: "100kb" }));
  app.use(cookieParser());

  // Refuse changes sent from other websites, and never let browsers cache private data.
  app.use("/api", checkOrigin(config));
  app.use("/api", (req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });

  // Routes anyone can use.
  app.get("/api/health", (req, res) => {
    res.json({ ok: true });
  });
  app.use("/api/auth", authRoutes(config));
  app.use("/api/support", supportRoutes(config));

  // Routes that need a logged-in user. requireAuth sets req.userId.
  const auth = requireAuth(config);
  app.use("/api/trades", auth, tradeRoutes());
  app.use("/api/stats", auth, statsRoutes());
  app.use("/api/options", auth, optionRoutes());
  app.use("/api/profile", auth, profileRoutes(config));

  // Any other /api address doesn't exist.
  app.use("/api", (req, res, next) => {
    next(new HttpError(404, "Not found."));
  });

  // In production this server also delivers the built frontend.
  if (config.isProduction && existsSync(frontendBuild)) {
    app.use(express.static(frontendBuild));

    // The frontend handles its own page addresses, so send index.html for any of them.
    app.use((req, res, next) => {
      if (req.method !== "GET" || !req.accepts("html")) {
        return next();
      }
      res.sendFile(path.join(frontendBuild, "index.html"));
    });
  }

  // Must be last: turns every error into a JSON response.
  app.use(errorHandler);
  return app;
}
