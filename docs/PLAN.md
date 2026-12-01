# Full-stack rebuild: approved plan

Layout: `client/` (React 19, Vite, Tailwind 4), `server/` (Express 5, Prisma 6, PostgreSQL), `shared/` (stats, validation, dates, constants).

Decisions
1. Stay on React 19.
2. Entry/exit, size, SL/TP, R-multiple, time, session, strategy, emotions and tags: database and API only, optional.
3. Public pages: login, register, Terms, Privacy, Support. Everything else needs login.
4. The seed creates one user from environment values and no trades.
5. `shared/` workspace so client and server calculate and validate identically.

Phases (one commit each): 1 plan and schema, 2 backend, 3 frontend port, 4 photo upload, 5 tests and docs.
