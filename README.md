# MIND METRICS: trading journal

A trading journal with Home, Dashboard, Daily stats, Trade log, Support and account pages.

- **Client:** React 19, Vite 8, Tailwind CSS 4, React Router, TanStack Query, React Hook Form + Zod
- **Server:** Node.js, Express 5, Prisma 6, PostgreSQL
- **Plain JavaScript** (ES modules) throughout

The journal starts **empty**. Every number on screen is worked out from trades you log yourself.
There is no demo data or sample trade anywhere in the code.

## Set up

You need Node.js 20.19 or newer, and PostgreSQL (through Docker, or installed locally).

```bash
npm install
docker compose up -d                  # local PostgreSQL on port 5432 (skip if you have your own)
cp server/.env.example server/.env    # then set JWT_SECRET (the file shows how to make one)
npm run db:generate                   # build the Prisma client
npm run db:deploy                     # create the tables
npm run dev                           # API on :4000, app on http://localhost:5173
```

Open the app and choose **Create an account**. Without Docker, point `DATABASE_URL` and
`TEST_DATABASE_URL` in `server/.env` at your own PostgreSQL.

| Command (from the root) | What it does |
|---|---|
| `npm run dev` | Runs server and client together, both reloading on change |
| `npm run build` | Builds the client into `client/dist/` |
| `npm run preview` | Serves that build on :4173 (the API must be running) |
| `npm start` | Runs the API |
| `npm test` | Runs the auth, trade and photo tests |
| `npm run db:migrate` | Creates and applies a migration after you change the schema |
| `npm run db:deploy` | Applies existing migrations |
| `npm run db:seed` | Creates one account from `SEED_EMAIL`, `SEED_PASSWORD`, `SEED_NAME` (no trades) |

## Tests

`npm test` uses `TEST_DATABASE_URL`, creating the database if needed. **It deletes everything in that database**,
and refuses to run if it is the same as `DATABASE_URL`. Photo tests use an in-memory stand-in for storage.

## Photos (optional)

Each trade can hold up to 6 JPG, PNG, WebP or GIF images of 5 MB each. Without storage settings the
photo field is hidden and everything else works.

1. Create a **private** bucket in Cloudflare R2 or Supabase Storage, plus an S3 access key for it.
2. Fill in the `S3_*` values in `server/.env` (examples for both are in the file) and restart the server.

The database holds only each file's key. The type is checked from the file's contents. Viewing uses signed
links that expire after an hour. Files are deleted when their photo or trade is deleted; if the storage
service fails at that moment, the server logs the key it couldn't remove. Deleting a user directly in the
database does not remove their files.

## Bring over data from the browser-only version

1. In the browser where you used the old version, open the app **at the same address as before**
   (browser storage belongs to the address), press F12, and paste into the Console:

   ```js
   const keys = ["tj-trades-v1", "tj-custom", "tj-profile"];
   const data = Object.fromEntries(keys.map((k) => [k, JSON.parse(localStorage.getItem(k))]));
   const a = document.createElement("a");
   a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
   a.download = "journal-export.json";
   a.click();
   ```

2. Register your account in the new app, then run:

   ```bash
   npm run import -w server -- path/to/journal-export.json --email you@example.com
   ```

Trades and custom options are imported; running it again adds nothing twice. Records the old app would
have skipped are reported and skipped, and over-long text is shortened with a warning.

## Layout

```
client/src/
  pages/        One component per page
  components/   layout, dashboard, charts, trades, common, legal, routing
  context/      Account, trades (+ statistics), side panel, toasts
  api/          The only code that talks to the server
  forms/        Zod schemas
  hooks/  utils/  styles/  assets/
server/
  src/routes/       auth, trades, images, stats, options, profile, support
  src/services/     trade rules and storage, localStorage import
  src/middleware/   auth, origin check, rate limits, error handler
  prisma/           schema, migrations, seed
  scripts/  tests/
shared/src/     Statistics, trade validation, dates, constants: used by client AND server
docs/PLAN.md    Decisions behind the rebuild
```

## API

All paths start with `/api`. Errors look like `{ "error": { "message", "fields"? } }`.

| Endpoint | Notes |
|---|---|
| `POST /auth/register`, `/auth/login`, `/auth/refresh`, `/auth/logout`; `GET /auth/me` | Sets or clears the session cookies |
| `GET /trades` | Query: `pair`, `type`, `result`, `from`, `to`, `page`, `limit` (max 200). Newest first |
| `POST /trades`; `GET`, `PATCH`, `DELETE /trades/:id` | |
| `GET`, `POST /trades/:id/images`; `DELETE /trades/:id/images/:imageId` | Upload as multipart field `image` |
| `GET /stats/summary`, `/stats/daily` | Query: `pair`, `from`, `to` |
| `GET`, `POST /options`; `DELETE /options/:id` | Custom entry methods, confluences, risk levels |
| `GET`, `PATCH /profile` | Changing the email needs `currentPassword` |
| `POST /support` | Works signed out |
| `GET /features`, `/health` | |

Trades also accept optional `time`, `entryPrice`, `exitPrice`, `size`, `stopLoss`, `takeProfit`,
`rMultiple`, `session`, `strategy`, `emotions` and `tags`. The app has no form fields for these yet.

## Security

- Passwords are hashed with bcrypt (12 rounds).
- A 15-minute access token and a rotating refresh token live in `httpOnly`, `SameSite=Lax` cookies
  (`Secure` in production). Only hashes of refresh tokens are stored; reusing an old one ends that login.
- Every query is filtered by the signed-in user. Writes from other origins are refused.
- Login, registration, refresh and support are rate limited. Limits are held in memory, per server process.
- `helmet` headers, CORS limited to `CLIENT_ORIGIN`, request validation with Zod.

## Deploying

The client and API must share one address. The simplest way is to let the API serve the built client:

```bash
npm install && npm run db:generate && npm run build && npm run db:deploy
NODE_ENV=production npm start
```

Set `JWT_SECRET`, `DATABASE_URL`, `CLIENT_ORIGIN` (your public address) and `TRUST_PROXY` (usually `1`),
and serve over HTTPS. Hosting the client on a different site from the API would need CSRF tokens and
different cookie settings first.

Before launch: fill the highlighted `[placeholders]` on the Terms and Privacy pages and have them legally
reviewed, and replace the placeholder `SUPPORT_EMAIL` in `client/src/config.js`.

## Calculations

- **Running** trades are open positions. They're listed under Open positions and left out of every closed-trade figure.
- **Net P&L** is the sum of closed trades. Amounts are summed in cents to avoid rounding drift.
- **Profit factor** is total won ÷ total lost. It shows "—" until there is at least one loss.
- **Win % by trades** is wins ÷ closed trades. Breakeven trades count as not won.
- **Win % by days** is green days ÷ days with at least one closed trade.
- **Home** shows the current calendar month. "This week" starts on Monday. **Dashboard** and **Daily stats** cover all time.

## Trade validation

The form and the server run the same rules (`shared/src/utils/trade.js`).

- Pair must be one from the list; trade date is required and can't be in the future (the server allows for time zones).
- P&L is required except for running trades. Profit must be above 0, loss below 0, breakeven is saved as 0. Two decimals at most.
- RR ratio and Max RR are optional, but must be numbers above 0 and up to 100.
- Custom risk levels must be a number above 0 and up to 100 (saved as "0.5%").
- Notes are limited to 2,000 characters; custom option names to 60.
- An identical trade (same date, pair, type, entry, result, P&L, RR and notes) can't be saved twice.

## Not included

- Password reset and in-app account deletion.
- Email. Support messages are saved in the `SupportMessage` table; nobody is notified, and the support
  screenshot sends only its file name.
- The quote of the day comes from a short built-in list.

## Styling

Tailwind CSS v4 through the official Vite plugin; theme tokens live in `client/src/styles/main.css`
(there's no `tailwind.config.js`). Light palette: `#F8FAFC` page, `#FFFFFF` cards, `#1E293B` text,
`#3B82F6` accent, `#E2E8F0` borders, profit `#047857`, loss `#DC2626`.
Always write Tailwind class names in full (`"pill-profit"`), never build them from pieces.

| Width | Layout |
|---|---|
| under 640px | Menu button, one column, trade cards, full-screen trade panel |
| 640px+ (`sm`) | Wider padding, two-column form rows |
| 768px+ (`md`) | Links in the header, 13-column trade table with the Pairs column pinned |
| 1024px+ (`lg`) | Two-column pages |
| 1536px+ (`2xl`) | Content widens |

Fonts are self-hosted: Rubik from `@fontsource-variable/rubik`, and a flags-only subset of Noto Color Emoji (SIL Open Font License).
