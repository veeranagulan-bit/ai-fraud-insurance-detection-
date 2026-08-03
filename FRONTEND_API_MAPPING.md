# FRONTEND_API_MAPPING.md

Base URL: `http://localhost:8000` (configure via `VITE_API_BASE_URL` in the frontend).
Auth: `Authorization: Bearer <token>` header on every endpoint except `/api/auth/login` and `/api/health`.

| Frontend Feature | Endpoint | Method | Request | Response (shape) | Live? |
|---|---|---|---|---|---|
| Login | `/api/auth/login` | POST | `{username, password}` | `{token, display_name, role, username}` | Real (sha256 check vs seeded users) |
| Logout | `/api/auth/logout` | POST | — | `{ok: true}` | Real |
| Dashboard KPIs | `/api/dashboard/summary` | GET | — | totals, status breakdown, risk distribution, avg risk | Real, computed from DB |
| Claims-by-type chart | `/api/dashboard/claims-by-type` | GET | — | `{items: [{claim_type, count}]}` | Real |
| Claims-over-time chart | `/api/dashboard/claims-over-time` | GET | — | `{items: [{month, total, fraud_labeled}]}` | Real |
| Bulk-analyze (demo helper) | `/api/dashboard/analyze-all?limit=` | POST | — | `{analyzed: n}` | Real — runs live scoring on unanalyzed claims |
| Claims list/search/filter | `/api/claims?q=&status=&risk_level=&claim_type=&page=&page_size=` | GET | — | `{items, total, page, page_size}` | Real |
| Claim detail | `/api/claims/{claim_id}` | GET | — | full claim + notes + audit history | Real |
| Submit new claim | `/api/claims` | POST | claim fields (see schema) | `{claim_id, status, message}` | Real — inserts into DB |
| Run AI analysis | `/api/claims/{claim_id}/analyze` | POST | — | fraud_probability, risk_level, component_scores (ml/nlp/dl), explanation, recommended_action | **Live model inference** |
| Claim event timeline | `/api/claims/{claim_id}/events` | GET | — | ordered lifecycle events, `flagged: bool` | Real data + rule-based flag (not RNN) |
| Claim network view | `/api/claims/{claim_id}/network` | GET | — | neighbors + relationship types + graph features | Real, from historical graph |
| Approve / Reject / Escalate / Start investigation | `/api/claims/{claim_id}/status` | POST | `{action, user_name, reason?}` | `{claim_id, status}` | Real, persisted + audited |
| Assign investigator | `/api/claims/{claim_id}/assign` | POST | `{investigator_name, user_name}` | `{claim_id, assigned_investigator}` | Real |
| Add investigator note | `/api/claims/{claim_id}/notes` | POST | `{author, note}` | `{ok: true}` | Real |
| Investigation queue | `/api/investigations/queue?status=&page=` | GET | — | escalated/under-investigation claims | Real |
| Investigation queue counts | `/api/investigations/counts` | GET | — | counts by status | Real |
| Model performance page | `/api/models/performance` | GET | — | ML/DL/NLP/RNN/GNN metrics, confusion matrices, best model | Real, from training run results |
| GenAI summary | `/api/genai/summary` | GET | — | synthetic-data stress test + augmentation lift | Real, from genai_synthetic.py output |
| GenAI synthetic claims table | `/api/genai/synthetic-claims?limit=` | GET | — | rows of synthetic claims | Real |
| Agentic AI summary | `/api/agent/summary` | GET | — | fraud-caught rate, auto-approve rate, thresholds | Real |
| Agentic AI adaptation log | `/api/agent/adaptation-log` | GET | — | threshold adjustments over training rounds | Real |
| Agentic AI decision history | `/api/agent/decisions?action=&limit=` | GET | — | 1,500 real historical perceive/reason/plan/act decisions | Real |
| Audit log (global) | `/api/audit?claim_id=&page=` | GET | — | audit entries | Real |

## Fields for "New Claim" form (matches `claims_clean.csv` schema exactly)
`policyholder_id, claim_type, claim_amount, claim_description, claim_date, claimant_age, annual_income, policy_tenure_months, prior_claims_count, city, gender, occupation, agent_id, bank_account`

## Not built (needs new backend work, flagged rather than faked in the frontend)
- Report export (PDF/CSV/Excel generation)
- File/document upload on investigation cases
- WebSocket/real-time notifications
- Role-based endpoint authorization (roles exist, aren't enforced yet)
- Password reset / MFA / real SSO

The frontend should render a clear "Not available — backend endpoint required"
state for any of the above, per the "no fake functionality" rule.
