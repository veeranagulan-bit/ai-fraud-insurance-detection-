# FraudIntel AI — Frontend

A professional, interactive frontend for the Insurance Claim Fraud Detection & Investigation backend, built against the **real, verified API contracts** in `backend/app/routers/*.py` — nothing here is mocked or invented.

## Stack
React 19 + TypeScript + Vite + Tailwind CSS v4 + React Router + Axios + Recharts + Lucide icons.

## Getting started

```bash
npm install
npm run dev
```

The app expects the backend at the URL in `.env`:

```
VITE_API_BASE_URL=http://localhost:8000
```

Start the backend first (from the `backend/` folder in your project):

```bash
pip install -r requirements.txt
uvicorn app.main:app --port 8000
```

> **Dependency note found during verification:** the backend's trained model artifacts (`fraud_project/02_dl/best_dl_model.joblib`, etc.) were saved with **scikit-learn 1.8.0**, but `requirements.txt` pins `scikit-learn==1.5.2`. Loading the DL model under the pinned version throws a `numpy.random` bit-generator unpickling error at startup. Installing `scikit-learn==1.8.0` and `numpy==2.0.2` (or newer) alongside the rest of `requirements.txt` resolves it — verified working end-to-end against every endpoint below. Consider updating `requirements.txt` to match the versions the artifacts were actually trained with.

Demo accounts (seeded by the backend on first run):

| Role | Email | Password |
|---|---|---|
| Fraud Analyst | analyst@fraudguard.ai | analyst123 |
| Investigator | investigator@fraudguard.ai | investigate123 |
| Admin | admin@fraudguard.ai | admin123 |

## What's implemented, mapped 1:1 to real endpoints

| Page | Backend endpoint(s) |
|---|---|
| Login | `POST /api/auth/login`, `POST /api/auth/logout` |
| Dashboard | `GET /api/dashboard/summary`, `/claims-by-type`, `/claims-over-time`, `POST /analyze-all` |
| Claims list | `GET /api/claims` (search/status/risk_level/claim_type/pagination) |
| Claim detail | `GET /api/claims/{id}`, `POST /{id}/analyze`, `GET /{id}/events`, `GET /{id}/network`, `POST /{id}/status`, `POST /{id}/assign`, `POST /{id}/notes` |
| New claim | `POST /api/claims` |
| Investigation queue | `GET /api/investigations/queue`, `/counts` |
| Model performance | `GET /api/models/performance` (ML, DL/MLP, NLP live; RNN/GNN training-run metrics, clearly labeled) |
| Generative AI | `GET /api/genai/summary`, `/api/genai/synthetic-claims` |
| Agentic AI | `GET /api/agent/summary`, `/adaptation-log`, `/decisions` |
| Audit logs | `GET /api/audit` |
| Analytics | Derived from the above (dashboard summary, claims-over-time, model metrics) |
| Fraud network | `GET /api/claims/{id}/network`, looked up via claim/policyholder search |

## Deliberately marked "not available"

The backend doesn't currently expose these, so the UI says so honestly instead of faking it:
- **Reports** — no report-generation/export endpoint.
- **Profile editing / password change** — auth only supports login/logout.
- **Portfolio-wide fraud cluster map** — network intelligence is per-claim/per-policyholder only; there's no aggregate clustering endpoint.
- **Notifications feed** — no notifications endpoint or WebSocket in the backend.
- **Investigation duration / false-positive-rate analytics** — no timestamps or reconciled outcomes are tracked for this yet.

## Project structure

```
src/
  api/          axios client, TS types, endpoint functions (1:1 with backend routes)
  components/    Sidebar, Header, AppShell, RiskGauge/Badges, KPI cards, empty/error/loading states
  context/       AuthContext (token/session handling)
  pages/         one file per route
  lib/           formatting helpers
```
