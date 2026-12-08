// Settings for `npm test`. The tests run against TEST_DATABASE_URL, never your real data.
import "dotenv/config";
import { defineConfig } from "vitest/config";

const url = process.env.TEST_DATABASE_URL;
// The tests empty every table, so they only run against a database set aside for them.
if (!url) throw new Error("Set TEST_DATABASE_URL (see backend/.env.example) before running tests.");
if (url === process.env.DATABASE_URL) throw new Error("TEST_DATABASE_URL must not be the same database as DATABASE_URL.");

export default defineConfig({
  test: {
    globalSetup: "./tests/globalSetup.js",
    fileParallelism: false,
    testTimeout: 20_000,
    env: { DATABASE_URL: url, JWT_SECRET: "test-secret-that-is-at-least-32-characters-long", NODE_ENV: "test" },
  },
});
