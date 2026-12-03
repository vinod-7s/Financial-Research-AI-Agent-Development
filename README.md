# Financial Research AI Agent

An AI-assisted financial research app with a React/Vite frontend and a
FastAPI backend.

## Requirements

- Node.js 20.19 or newer, or 22.12 or newer
- pnpm
- Python 3.12 or newer

## Run locally

Install the JavaScript and Python dependencies from the project root:

```powershell
pnpm install --frozen-lockfile
python -m pip install -r backend/requirements.txt
```

Start the backend and frontend in separate terminals:

```powershell
pnpm dev:api
```

```powershell
pnpm dev
```

Open <http://localhost:5000>. The Vite development server proxies `/api`
requests to the backend at `http://localhost:8000`.

The frontend port and base path default to `5000` and `/`. Set `PORT` or
`BASE_PATH` in the frontend terminal to override them. The backend listens on
port `8000` by default; if you change its `PORT`, set `API_PORT` in the
frontend terminal to the same port so the development proxy can reach it.

## Configure the AI assistant

For local Gemini use, copy `backend/.env.example` to `backend/.env` and set
`GEMINI_API_KEY` to your key from [Google AI Studio](https://aistudio.google.com/apikey).
The backend reads this file; it is ignored by Git. Keep the key server-side and
never put it in frontend variables such as `VITE_*`. In PowerShell, run
`Copy-Item backend\.env.example backend\.env` first, then restart `pnpm dev:api`
after saving the key.

The assistant uses Gemini by default when `GEMINI_API_KEY` is set. The optional
`GEMINI_MODEL` defaults to `gemini-3.5-flash-lite`. If Gemini is not configured,
the backend uses `CLAUDE_API_KEY` when present, then its rule-based fallback.
For Railway, set `GEMINI_API_KEY` (and optionally `GEMINI_MODEL`) in the API
service's environment variables instead of uploading a `.env` file.

## Build

```powershell
pnpm build
```

## Deploy frontend to Netlify

The frontend is a static Vite site. The Python API must run separately; the
existing Railway configuration can be used to deploy it.

1. Deploy the API from this repository to Railway.
2. Set `ALLOWED_ORIGINS` on Railway to your Netlify site origin, for example
   `https://your-site.netlify.app`.
3. Import this repository into Netlify. The included `netlify.toml` sets the
   frontend build command, publish directory, and SPA fallback.
4. Set the Netlify environment variable `VITE_API_URL` to the Railway API
   origin, for example `https://your-api.up.railway.app` (no trailing slash),
   then trigger a new deploy.

The API defaults to `PUBLIC_DEMO_MODE=true`. Market research and calculators
remain public; portfolio, watchlist, expense, and budget data stay in the
visitor's browser and do not sync across devices. The broker page lists the
current provider catalog, but it does not accept credentials or place orders.
Each broker requires its own secure integration and sandbox testing before live
trading can be enabled. Market quotes refresh in the app every five minutes
and may be delayed by the upstream data provider; they are not tick-by-tick
real-time.

Email/password accounts are available on the broker page for account setup.
To enable registration, set `AUTH_FRONTEND_URL` to the exact Netlify origin,
set `ALLOWED_ORIGINS` to the exact frontend origin (never `*`), and configure
`SMTP_HOST`, `SMTP_PORT`, `SMTP_FROM`, and, if required by the provider,
`SMTP_USERNAME` and `SMTP_PASSWORD` on Railway. Use
`AUTH_COOKIE_SECURE=true` and `AUTH_COOKIE_SAMESITE=none` for Netlify-to-Railway
cross-origin requests. Keep the cookie settings in the frontend/server
deployment configuration, not in client-side Vite variables. Some browsers
block third-party cookies between the default Netlify and Railway domains;
custom frontend/API domains under the same parent domain provide more reliable
session cookies.

The current account store uses SQLite at `backend/finance.db` by default.
For deployed accounts, mount persistent storage and set
`FINANCE_DB_PATH` to a file on that volume (for example `/data/finance.db`),
then run a single API instance; do not enable live trading on ephemeral or
horizontally scaled SQLite storage. `PUBLIC_DEMO_MODE=true` continues to block the shared
personal-data and broker endpoints. Never send broker passwords or API keys to
the AI assistant.
