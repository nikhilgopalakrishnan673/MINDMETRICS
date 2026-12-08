import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { HttpError } from "./lib/errors.js";
import { createStorage } from "./lib/storage.js";
import { requireAuth } from "./middleware/auth.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { checkOrigin } from "./middleware/security.js";
import authRoutes from "./routes/auth.js";
import optionRoutes from "./routes/options.js";
import profileRoutes from "./routes/profile.js";
import statsRoutes from "./routes/stats.js";
import supportRoutes from "./routes/support.js";
import tradeRoutes from "./routes/trades.js";

const CLIENT_DIST = path.join(path.dirname(fileURLToPath(import.meta.url)), "../../frontend/dist");

export function createApp(config, { storage = createStorage(config.s3) } = {}) {
  const app = express();
  app.set("trust proxy", config.trustProxy);
  // Photos load straight from storage through signed links, so its address must be allowed.
  const imageSources = ["'self'", "data:", "blob:", ...(storage?.origins ?? [])];
  app.use(helmet({ contentSecurityPolicy: { directives: { imgSrc: imageSources } } }));
  app.use(cors({ origin: config.clientOrigins, credentials: true }));
  app.use(express.json({ limit: "100kb" }));
  app.use(cookieParser());
  app.use("/api", checkOrigin(config), (req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });

  app.get("/api/health", (req, res) => res.json({ ok: true }));
  app.use("/api/auth", authRoutes(config));
  app.use("/api/support", supportRoutes(config));

  // Everything below needs a signed-in user.
  const auth = requireAuth(config);
  app.get("/api/features", auth, (req, res) => res.json({ photos: !!storage }));
  app.use("/api/trades", auth, tradeRoutes(storage));
  app.use("/api/stats", auth, statsRoutes());
  app.use("/api/options", auth, optionRoutes());
  app.use("/api/profile", auth, profileRoutes(config));
  app.use("/api", (req, res, next) => next(new HttpError(404, "Not found.")));

  // In production the built client is served from the same origin as the API.
  if (config.isProduction && existsSync(CLIENT_DIST)) {
    app.use(express.static(CLIENT_DIST));
    app.use((req, res, next) => {
      if (req.method !== "GET" || !req.accepts("html")) return next();
      res.sendFile(path.join(CLIENT_DIST, "index.html"));
    });
  }

  app.use(errorHandler);
  return app;
}
