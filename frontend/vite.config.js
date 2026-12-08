// Vite builds the frontend and runs the development server.
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// The browser talks to one address; Vite passes requests starting with /api on to the backend.
// API_URL (see .env.example) says where the backend is.
const proxy = {
  "/api": { target: process.env.API_URL || "http://localhost:4000", changeOrigin: false },
};

export default defineConfig({
  plugins: [react()],
  server: { port: 5173, open: true, proxy },
  preview: { proxy },
});
