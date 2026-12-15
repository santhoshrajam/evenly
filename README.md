# Evenly – split bills, we remind your friends

Capstone prototype. `backend/` is the Node.js API (MongoDB Atlas); `frontend/` is the React web app.
On Render, `render.yaml` builds the web app and serves it from the API on one address.

## Switch on the AI bill reader
1. Create a free key at https://aistudio.google.com/apikey
2. In Render, open the `evenly-sg` service > Environment, add `GEMINI_API_KEY` and save. Never put the key in the code.
Without a key, "Scan Bill" falls back to plain text scanning. `GEMINI_MODEL` is optional (default `gemini-flash-latest`).

## Get the scoreboard numbers
Put `MONGODB_URI=...` in `backend/.env`, then double-click `backend/get-scoreboard.bat` and type your own and test numbers.
It only reads the database. It also saves `backend/scoreboard.csv`, one line per group.

## Tests
`cd backend && npm test` · `npm run test:integration` (downloads a test database once) · `cd frontend && npm test`
