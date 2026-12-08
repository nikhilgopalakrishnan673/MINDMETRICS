# Trading rules

Constants, trade checks, statistics and date helpers.

The backend and the frontend each have a copy of this folder, and **the two must be identical**.
When you change a file here, copy it to the same place on the other side:

- `backend/src/rules/`
- `frontend/src/rules/`

`npm test` (in `backend/`) fails if they differ.
