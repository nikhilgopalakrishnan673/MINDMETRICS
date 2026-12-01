import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// The browser talks to one origin; Vite forwards /api to the Express server.
const proxy = { "/api": { target: process.env.API_URL || "http://localhost:4000", changeOrigin: false } };

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 5173, open: true, proxy },
  preview: { proxy },
});
