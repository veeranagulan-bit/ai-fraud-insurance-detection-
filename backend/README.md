# Fraud Detection API (backend)

A real FastAPI service that wraps the trained artifacts from `fraud_project/`
(Random Forest, MLP, TF-IDF+LogReg, graph/GCN features, and the agentic
decision logic) so a frontend can call live endpoints instead of static files.

## Why this exists
The original `fraud_project/` deliverable is a data-science pipeline (a
sequence of scripts producing `.joblib` models and result `.json` files) —
there was no running web server anywhere in it. This backend is that
missing layer, built to genuinely call the real trained models rather than
fabricate responses.

## Setup

```bash
cd backend
python3 -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate
pip install -r requirements.txt
```

Place `fraud_project/` as a sibling of `backend/` (this repo ships them
that way already):

```
your-project/
├── backend/
└── fraud_project/
```

If you keep it somewhere else, set:
```bash
export FRAUD_PROJECT_DIR=/path/to/fraud_project
```

## Run

```bash
uvicorn app.main:app --reload --port 8000
```

Interactive API docs: http://localhost:8000/docs

## Demo accounts (seeded on first run)
| Email | Password | Role |
|---|---|---|
| analyst@fraudguard.ai | analyst123 | Fraud Analyst |
| investigator@fraudguard.ai | investigate123 | Investigator |
| admin@fraudguard.ai | admin123 | Admin |

## What's genuinely live vs. what's precomputed

| Capability | Status |
|---|---|
| ML (Random Forest) fraud score | **Live** — real `predict_proba()` per claim |
| NLP (TF-IDF+LogReg) text score, keywords | **Live** |
| DL (MLP on tabular+graph+GCN-embedding features) | **Live**, but only for policyholders with existing network history (new policyholders: `dl_mlp_available: false`, never a fake number) |
| Ring-membership / network lookup | **Live**, from precomputed graph features (real, computed once from the historical graph — a brand-new policyholder legitimately has none yet) |
| Agentic decision (combined score, action, explanation) | **Live** — same weighted-ensemble + threshold logic as `07_agentic_ai/agent.py`, callable per-claim on demand |
| RNN sequence risk / GNN embedding *re-training* | **Not live** — the from-scratch NumPy RNN/GCN weights aren't persisted for single-sample re-inference. Aggregate performance is served as-is from the training run (`/api/models/performance`); per-claim event timelines are real data with a transparent rule-based flag, clearly labeled as such (not claimed to be RNN output) |
| GenAI synthetic claims / stress-test metrics | **Static, but real** — served from the actual `genai_synthetic.py` output, not invented |
| Historical agent decisions (1,500 claims) | **Static, but real** — the actual audit trail from running `agent.py` |
| Claim status / investigation workflow / notes / audit log | **Live and stateful** — backed by SQLite (`app/fraud_app.db`, auto-created), this is new functionality that didn't exist before since the original project had no persistence layer at all |

Every place the API can't give a real number, it says so explicitly
(`available: false`, `dl_mlp_available: false`, or a `note`/`scope` field) —
per the "never show fake statistics" requirement, rather than guessing.

## Not implemented (flagged honestly, not silently skipped)
- Report generation (PDF/CSV/Excel export) — no such logic existed in
  `fraud_project/`; would need to be built new.
- Real-time notifications / websockets.
- Document/file upload for investigation cases.
- Role-based route restriction (roles are tracked and returned by
  `/api/auth/login`, but no endpoint currently checks them).
- Anything resembling production auth (OAuth/SSO, password reset, MFA).

See `../FRONTEND_API_MAPPING.md` for the full endpoint-by-endpoint mapping.
