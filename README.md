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
