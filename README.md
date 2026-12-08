# MIND METRICS: trading journal

Log your trades with their confluences and chart photos, and see your P&L, win rate, profit factor and calendar.

The journal starts **empty**. Every number on screen is worked out from trades you log yourself.

| Folder | What it is | Main tools |
|---|---|---|
| `backend/` | The server and database | Node.js, Express 5, Prisma 6, PostgreSQL, bcrypt |
| `frontend/` | What you see in the browser | React 19, React-Bootstrap, React Router, Vite |

Everything is plain JavaScript.

## Set up (once)

You need [Node.js](https://nodejs.org) 20.19 or newer and [PostgreSQL](https://www.postgresql.org/download/windows/) 17.

**1. Backend**

```powershell
cd backend
npm install
copy .env.example .env     # then open .env and fill it in (see below)
npm run db:generate        # builds the database code from prisma/schema.prisma
npm run db:deploy          # creates the database and its tables
```

In `backend/.env`, set at least:

- `DATABASE_URL` and `TEST_DATABASE_URL`: put your PostgreSQL password where it says `YOURPASSWORD`.
- `JWT_SECRET`: a long random text. The file shows a command that makes one.

**2. Frontend**

```powershell
cd frontend
npm install
```

## Run

Use two terminals.

```powershell
cd backend
npm run dev                # the API, on http://localhost:4000
```

```powershell
cd frontend
npm run dev                # the app; open the address it prints (usually http://localhost:5173)
```

Choose **Create an account** on the first visit.

## Commands

| In | Command | What it does |
|---|---|---|
| backend | `npm run dev` | Runs the server and restarts it when you change a file |
| backend | `npm start` | Runs the server |
| backend | `npm test` | Runs the tests |
| backend | `npm run db:migrate` | After changing `schema.prisma`: updates the tables |
| backend | `npm run db:deploy` | Applies existing table changes (new computer, or a server) |
| backend | `npm run db:seed` | Creates one account from the `SEED_...` settings (no trades) |
| frontend | `npm run dev` | Runs the app while you work on it |
| frontend | `npm run build` | Builds the app into `frontend/dist/` |

`npm test` uses `TEST_DATABASE_URL` and **deletes everything in that database**. It refuses to run if it is the
same as `DATABASE_URL`.

## Folders

```
backend/
  prisma/          schema.prisma (the tables), migrations, seed
  src/
    index.js       starts the server
    app.js         puts the server together
    routes/        one file per group of addresses: auth, trades, images, options, stats, profile, support
    services/      the longer database work: trades, old-data import
    middleware/    login check, security, error handling
    lib/           small helpers: session cookie, passwords, image type, dates
    rules/         trading rules (same as the frontend copy)
  postman/         requests for testing the API
  scripts/  tests/
frontend/
  src/
    pages/         one file per page
    components/    the pieces pages are made of
    context/       data shared across pages: login, trades, side panel, messages
    hooks/         custom options, trade photos, Esc key
    api/           the only code that talks to the backend
    rules/         trading rules (same as the backend copy)
    styles/        main.css: colours and the few styles Bootstrap lacks
```

**Following one action** (saving a trade): `components/trades/TradeForm.jsx` → `context/TradesContext.jsx` →
`api/endpoints.js` → `backend/src/routes/trades.js` → `backend/src/services/trades.js` → the database.

## The database

`backend/prisma/schema.prisma` describes five tables and explains how to read it.

| Table | Holds |
|---|---|
| `User` | Name, email, password hash |
| `Trade` | One journal entry, including its confluences |
| `TradeImage` | A photo attached to a trade (the file itself is stored here) |
| `CustomOption` | Entry methods, confluences and risk levels a trader added |
| `SupportMessage` | Messages from the Support page |

To look at the data in your browser, run `npx prisma studio` inside `backend`.

## Test the API with Postman

1. Start the backend.
2. In Postman choose **Import** and pick the two `.json` files in `backend/postman/`.
3. Select the **MIND METRICS local** environment (top right).
4. Send the requests from top to bottom. "Log in" saves the cookie, and later requests use it.

For **Upload photo** you may need to pick the file yourself in the Body tab (`sample-chart.png` is in that folder).

## API

All addresses start with `/api`. Errors look like `{ "error": { "message", "fields"? } }`.

| Address | Notes |
|---|---|
| `POST /auth/register`, `/auth/login`, `/auth/logout`; `GET /auth/me` | Sets or removes the login cookie |
| `GET`, `PATCH /profile` | Changing the email needs `currentPassword` |
| `GET /trades` | Filters: `pair`, `type`, `result`, `from`, `to`, `page`, `limit` (max 200). Newest first |
| `POST /trades`; `GET`, `PATCH`, `DELETE /trades/:id` | |
| `GET`, `POST /trades/:id/images` | Upload as a form field called `image` |
| `GET`, `DELETE /trades/:id/images/:imageId` | The picture itself, or remove it |
| `GET`, `POST /options`; `DELETE /options/:id` | `kind` is `entry`, `pos`, `neg` or `risk` |
| `GET /stats/summary`, `/stats/daily` | Filters: `pair`, `from`, `to` |
| `POST /support` | Works logged out |
| `GET /health` | |

## Rules

**Calculations**
- **Running** trades are open positions. They are listed under Open positions and left out of closed-trade figures.
- **Net P&L** is the sum of closed trades, added in cents to avoid rounding drift.
- **Profit factor** is total won ÷ total lost. It shows "—" until there is a loss.
- **Win % by trades** is wins ÷ closed trades (breakeven counts as not won). **By days** is green days ÷ trading days.
- **Home** shows the current month; "this week" starts on Monday. **Dashboard** and **Daily stats** cover all time.

**Trade checks** (the form and the server run the same ones)
- The pair must be from the list. The date is required and can't be in the future.
- P&L is required except for running trades. Profit is above 0, loss below 0, breakeven is saved as 0.
- RR ratio and Max RR are optional numbers above 0 and up to 100. A custom risk level is up to 100%.
- Notes up to 2,000 characters; option names up to 60; up to 6 photos of 5 MB (JPG, PNG, WebP, GIF).
- The same trade can't be saved twice.

## Security

- Passwords are hashed with bcrypt (12 rounds).
- Login is a signed token in an `httpOnly`, `SameSite=Lax` cookie (`Secure` in production), lasting `JWT_DAYS` days.
  Logging out removes it from the browser, but a copied token would work until it expires.
- Every database query is limited to the logged-in user. Changes sent from other websites are refused.
- Login, registration and support are rate limited. Photo types are checked from the file's contents.

## Bring over data from the old browser-only version

1. In the browser you used the old version in, open the app **at the same address as before**, press F12 and paste
   the snippet from the top of `backend/scripts/import-localstorage.js` into the Console. It downloads a file.
2. Create your account in this app, then run inside `backend`:

   ```powershell
   npm run import -- path\to\journal-export.json --email you@example.com
   ```

Running it twice adds nothing twice.

## Putting it online

The backend can serve the built frontend, so both use one address:

```powershell
cd frontend; npm install; npm run build
cd ..\backend; npm install; npm run db:generate; npm run db:deploy
$env:NODE_ENV="production"; npm start
```

Set `DATABASE_URL`, `JWT_SECRET`, `CLIENT_ORIGIN` (your public address) and `TRUST_PROXY` (usually `1`), and use HTTPS.

Before launch: fill in the highlighted `[placeholders]` on the Terms and Privacy pages, have them legally reviewed,
and replace `SUPPORT_EMAIL` in `frontend/src/config.js`.

## Not included

- Password reset and deleting your account from inside the app.
- Email. Support messages are only saved in the database.
