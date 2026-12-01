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

The API defaults to `PUBLIC_DEMO_MODE=true`. In this no-login mode, market
research and calculators remain available, while personal and broker data
endpoints are disabled. Set `PUBLIC_DEMO_MODE=true` explicitly in Railway for
the public deployment.
