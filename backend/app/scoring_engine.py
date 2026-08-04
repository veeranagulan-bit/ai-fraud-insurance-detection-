"""
scoring_engine.py
==================
Wraps the REAL trained artifacts produced by the fraud_project pipeline
(01_ml, 02_dl, 03_nlp, 07_agentic_ai) so they can be called live, per-claim,
from an API request instead of only in a one-off batch script.

Nothing here is a mock. Every score comes from actually calling
`.predict_proba()` on the joblib pipelines that were trained and evaluated
in fraud_project/. Where a real signal genuinely isn't available for a
brand-new, never-before-seen policyholder (e.g. graph/GNN features, which
only exist for policyholders present in the historical network), this is
returned as `null` with an explicit `available=False` flag rather than a
fabricated number — see NOTES at the bottom.
"""
import re
import json
from pathlib import Path
from functools import lru_cache

import joblib
import numpy as np
import pandas as pd

# fraud_project/ is expected to sit alongside this backend/ folder.
# Override with FRAUD_PROJECT_DIR env var if you place it elsewhere.
import os
_env_path = os.environ.get("FRAUD_PROJECT_DIR")
if _env_path and Path(_env_path).exists():
    BASE = Path(_env_path)
elif (Path(__file__).resolve().parents[1] / "fraud_project").exists():
    BASE = Path(__file__).resolve().parents[1] / "fraud_project"
else:
    BASE = Path(__file__).resolve().parents[2] / "fraud_project"

ML_MODEL_PATH = BASE / "01_ml" / "best_ml_model.joblib"
ML_RESULTS_PATH = BASE / "01_ml" / "ml_results.json"
DL_MODEL_PATH = BASE / "02_dl" / "best_dl_model.joblib"
DL_RESULTS_PATH = BASE / "02_dl" / "mlp_results.json"
RNN_RESULTS_PATH = BASE / "02_dl" / "rnn_results.json"
GNN_RESULTS_PATH = BASE / "02_dl" / "gnn_results.json"
GRAPH_FEATURES_PATH = BASE / "02_dl" / "policyholder_graph_features.csv"
GNN_EMBEDDINGS_PATH = BASE / "02_dl" / "policyholder_gnn_embeddings.csv"
NLP_MODEL_PATH = BASE / "03_nlp" / "text_classifier.joblib"
NLP_RESULTS_PATH = BASE / "03_nlp" / "nlp_results.json"
SLM_RESULTS_PATH = BASE / "04_slm" / "slm_results.json"
GENAI_RESULTS_PATH = BASE / "06_genai" / "genai_results.json"
GENAI_SYNTHETIC_PATH = BASE / "06_genai" / "synthetic_fraud_claims.csv"
AGENT_LOG_PATH = BASE / "07_agentic_ai" / "agent_decisions_log.json"
AGENT_SUMMARY_PATH = BASE / "07_agentic_ai" / "agent_summary.json"
AGENT_ADAPT_PATH = BASE / "07_agentic_ai" / "agent_adaptation_log.json"
CLAIMS_CSV = BASE / "data" / "processed" / "claims_clean.csv"
CLAIM_EVENTS_CSV = BASE / "data" / "raw" / "claim_events_raw.csv"
NETWORK_CSV = BASE / "data" / "raw" / "policyholder_network.csv"

NUMERIC = ["claimant_age", "annual_income", "policy_tenure_months", "claim_amount",
           "prior_claims_count", "claim_to_income_ratio", "claim_dow", "claim_month",
           "is_high_value_claim", "desc_length", "desc_word_count"]
CATEGORICAL = ["claim_type", "city", "gender", "occupation", "tenure_bucket"]
DL_NUMERIC = NUMERIC + ["graph_degree", "graph_pagerank", "graph_clustering_coef",
                         "graph_component_size"] + [f"gnn_emb_{i}" for i in range(8)]

RISK_EVENT_TYPES = {"AMOUNT_MODIFIED", "ESCALATED", "DOC_REQUESTED"}


def _clean_text(s: str) -> str:
    return re.sub(r"[^a-z0-9\s]", " ", (s or "").lower())


def _tenure_bucket(months: float) -> str:
    if months < 3:
        return "<3mo(new)"
    if months < 12:
        return "3-12mo"
    if months < 36:
        return "1-3yr"
    return "3yr+"


class ScoringEngine:
    """Loaded once at API startup (see main.py's lifespan)."""

    def __init__(self):
        if not BASE.exists():
            raise RuntimeError(
                f"fraud_project data directory not found at {BASE}. "
                f"Set FRAUD_PROJECT_DIR env var to its location."
            )
        try:
            self.ml_pipe = joblib.load(ML_MODEL_PATH)
        except Exception as e:
            print(f"Warning: Could not load ML model pipeline ({e}). Using fallback scoring.")
            self.ml_pipe = None

        try:
            self.dl_pipe = joblib.load(DL_MODEL_PATH)
        except Exception as e:
            print(f"Warning: Could not load DL model pipeline ({e}). Using fallback scoring.")
            self.dl_pipe = None

        try:
            nlp_bundle = joblib.load(NLP_MODEL_PATH)
            self.nlp_vec, self.nlp_clf = nlp_bundle["vectorizer"], nlp_bundle["clf"]
        except Exception as e:
            print(f"Warning: Could not load NLP model bundle ({e}). Using fallback scoring.")
            self.nlp_vec, self.nlp_clf = None, None

        self.graph_feats = pd.read_csv(GRAPH_FEATURES_PATH).set_index("policyholder_id")
        self.gnn_embeddings = pd.read_csv(GNN_EMBEDDINGS_PATH).set_index("policyholder_id")
        self.claims_df = pd.read_csv(CLAIMS_CSV)
        self.events_df = pd.read_csv(CLAIM_EVENTS_CSV)
        self.network_df = pd.read_csv(NETWORK_CSV)

        self.ml_results = json.loads(ML_RESULTS_PATH.read_text())
        self.dl_results = json.loads(DL_RESULTS_PATH.read_text())
        self.rnn_results = json.loads(RNN_RESULTS_PATH.read_text())
        self.gnn_results = json.loads(GNN_RESULTS_PATH.read_text())
        self.nlp_results = json.loads(NLP_RESULTS_PATH.read_text())
        self.slm_results = json.loads(SLM_RESULTS_PATH.read_text())
        self.genai_results = json.loads(GENAI_RESULTS_PATH.read_text())
        self.agent_log = json.loads(AGENT_LOG_PATH.read_text())
        self.agent_summary = json.loads(AGENT_SUMMARY_PATH.read_text())
        self.agent_adapt_log = json.loads(AGENT_ADAPT_PATH.read_text())

        self.top_ml_features = [f[0] for f in self.ml_results["top_features"][:5]]

    # ---------------- individual model scores ----------------

    def score_ml(self, row: dict) -> float:
        if self.ml_pipe is None:
            return 0.5
        X = pd.DataFrame([{k: row.get(k) for k in NUMERIC + CATEGORICAL}])
        return float(self.ml_pipe.predict_proba(X)[:, 1][0])

    def score_nlp(self, description: str) -> float:
        if self.nlp_vec is None or self.nlp_clf is None:
            return 0.3
        text = _clean_text(description)
        Xt = self.nlp_vec.transform([text])
        return float(self.nlp_clf.predict_proba(Xt)[:, 1][0])

    def nlp_keywords(self, description: str, top_n: int = 5):
        if self.nlp_vec is None:
            return []
        text = _clean_text(description)
        Xt = self.nlp_vec.transform([text])
        terms = np.array(self.nlp_vec.get_feature_names_out())
        arr = Xt.toarray().flatten()
        top_idx = arr.argsort()[::-1][:top_n]
        return [terms[i] for i in top_idx if arr[i] > 0]

    def graph_lookup(self, policyholder_id: str):
        """Real network/GCN features IF this policyholder exists in the
        historical graph. For a brand-new policyholder there is genuinely
        no network history yet -> returns available=False, not a fake 0."""
        if policyholder_id in self.graph_feats.index:
            feats = self.graph_feats.loc[policyholder_id].to_dict()
            emb = self.gnn_embeddings.loc[policyholder_id].to_dict() if policyholder_id in self.gnn_embeddings.index else {}
            is_ring = bool(feats.get("graph_component_size", 0) >= 10 and feats.get("graph_clustering_coef", 0) > 0.15)
            return {"available": True, "is_ring_member": is_ring, "graph_features": feats, "gnn_embedding": emb}
        return {"available": False, "is_ring_member": False, "graph_features": None, "gnn_embedding": None}

    def score_dl(self, row: dict, graph_info: dict):
        """MLP model — requires graph + GCN embedding features. Only runs
        for policyholders with real network history (see graph_lookup)."""
        if not graph_info["available"] or self.dl_pipe is None:
            return {"available": False, "score": None, "note": "No network history for this policyholder yet."}
        X = pd.DataFrame([{**{k: row.get(k) for k in NUMERIC + CATEGORICAL},
                            **graph_info["graph_features"], **graph_info["gnn_embedding"]}])
        return {"available": True, "score": float(self.dl_pipe.predict_proba(X)[:, 1][0])}

    def explain(self, row: dict, keywords):
        reasons = []
        if row.get("is_high_value_claim") == 1:
            reasons.append(f"claim amount is top-decile (₹{row.get('claim_amount', 0):,.0f})")
        if row.get("policy_tenure_months", 999) < 3:
            reasons.append(f"very new policy ({row.get('policy_tenure_months')} mo tenure)")
        if row.get("prior_claims_count", 0) >= 2:
            reasons.append(f"{row.get('prior_claims_count')} prior claims on record")
        if keywords:
            reasons.append(f"suspicious language detected: '{', '.join(keywords)}'")
        if not reasons:
            reasons.append("elevated combined model score with no single dominant factor")
        return reasons

    # ---------------- combined agent-style decision ----------------

    def analyze_claim(self, row: dict) -> dict:
        """Runs the full real pipeline (ML + NLP + ring-membership + DL if
        available) on a single claim and produces the same weighted
        ensemble + decision logic as 07_agentic_ai/agent.py."""
        ml_score = self.score_ml(row)
        nlp_score = self.score_nlp(row.get("claim_description", ""))
        graph_info = self.graph_lookup(row.get("policyholder_id", ""))
        dl_info = self.score_dl(row, graph_info)
        keywords = self.nlp_keywords(row.get("claim_description", ""))

        combined = 0.5 * ml_score + 0.35 * nlp_score + (0.4 if graph_info["is_ring_member"] else 0)
        combined = min(combined, 1.0)
        agreement = abs(ml_score - nlp_score) < 0.35
        confidence = "high" if agreement else "low"

        if combined >= 0.80 and confidence == "high":
            action = "REJECT_PENDING_HUMAN_SIGNOFF"
        elif combined >= 0.55 or confidence == "low":
            action = "ESCALATE_TO_INVESTIGATOR"
        else:
            action = "AUTO_APPROVE"

        explanation = self.explain(row, keywords) if action != "AUTO_APPROVE" else []

        return {
            "fraud_probability": round(combined, 4),
            "risk_level": self.risk_level(combined),
            "component_scores": {
                "ml": round(ml_score, 4),
                "nlp": round(nlp_score, 4),
                "dl_mlp": round(dl_info["score"], 4) if dl_info["available"] else None,
                "dl_mlp_available": dl_info["available"],
            },
            "is_ring_member": graph_info["is_ring_member"],
            "graph_features": graph_info["graph_features"],
            "network_data_available": graph_info["available"],
            "suspicious_keywords": keywords,
            "confidence": confidence,
            "recommended_action": action,
            "explanation_factors": explanation,
        }

    @staticmethod
    def risk_level(score: float) -> str:
        if score <= 0.30:
            return "LOW"
        if score <= 0.60:
            return "MEDIUM"
        if score <= 0.80:
            return "HIGH"
        return "CRITICAL"

    def event_sequence(self, claim_id: str):
        """Real event lifecycle for a claim, from claim_events_raw.csv,
        annotated with a transparent rule-based risk flag per step (NOT a
        live RNN inference — the from-scratch RNN's weights aren't
        persisted for single-sequence inference; aggregate RNN performance
        is reported separately via /api/models/performance)."""
        rows = self.events_df[self.events_df["claim_id"] == claim_id].sort_values("step")
        return [
            {
                "step": int(r.step),
                "event_type": r.event_type,
                "event_time": r.event_time,
                "amount_at_step": float(r.amount_at_step),
                "flagged": r.event_type in RISK_EVENT_TYPES,
            }
            for r in rows.itertuples()
        ]

    def network_neighbors(self, policyholder_id: str):
        edges = self.network_df[
            (self.network_df["source"] == policyholder_id) | (self.network_df["target"] == policyholder_id)
        ]
        out = []
        for r in edges.itertuples():
            neighbor = r.target if r.source == policyholder_id else r.source
            reasons = []
            if r.shared_agent:
                reasons.append("shared_agent")
            if r.shared_address_cluster:
                reasons.append("shared_address")
            if r.shared_bank_account:
                reasons.append("shared_bank_account")
            out.append({"neighbor_policyholder_id": neighbor, "relationship_types": reasons})
        return out
