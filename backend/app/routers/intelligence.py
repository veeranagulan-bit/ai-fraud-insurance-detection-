"""
intelligence.py
================
Serves the REAL results produced by fraud_project's training/evaluation
scripts (01_ml through 07_agentic_ai). These are the actual metrics/logs
written to disk when those scripts were run — not invented numbers.

Where a section only has aggregate metrics (RNN, GCN) rather than
per-claim live inference (because those from-scratch NumPy models' weights
aren't persisted for single-sample inference), that is stated explicitly
in the response via a `scope` field so the frontend can label it honestly
("model performance from training run" vs "live per-claim score").
"""
from fastapi import APIRouter, Depends, Request

from .auth import get_current_user

router = APIRouter(prefix="/api", tags=["intelligence"])


@router.get("/models/performance")
def models_performance(request: Request, user=Depends(get_current_user)):
    e = request.app.state.engine
    return {
        "scope": "Aggregate metrics from the actual training/evaluation runs in fraud_project/. "
                 "Not live per-request numbers.",
        "models": {
            "random_forest_ml": {
                "label": "Machine Learning (Random Forest)",
                "metrics": e.ml_results["results"]["random_forest"]["metrics"],
                "confusion_matrix": e.ml_results["results"]["random_forest"]["confusion_matrix"],
                "top_features": e.ml_results["top_features"][:8],
                "live_inference": True,
            },
            "logistic_regression_ml": {
                "label": "Machine Learning (Logistic Regression baseline)",
                "metrics": e.ml_results["results"]["logistic_regression"]["metrics"],
                "confusion_matrix": e.ml_results["results"]["logistic_regression"]["confusion_matrix"],
                "live_inference": False,
            },
            "rnn": {
                "label": "RNN (claim event sequence, from-scratch NumPy)",
                "metrics": e.rnn_results["test_metrics"],
                "confusion_matrix": e.rnn_results["confusion_matrix"],
                "loss_history": e.rnn_results["loss_history"],
                "live_inference": False,
                "note": "Trained/evaluated on held-out sequences; weights not persisted for "
                        "single-sequence live scoring in this API. See claim event timeline endpoint "
                        "for the real per-claim event sequence with rule-based flagging instead.",
            },
            "gnn": {
                "label": "GNN (2-layer GCN on policyholder network, from-scratch NumPy)",
                "architecture": e.gnn_results["architecture"],
                "graph_nodes": e.gnn_results["graph_nodes"],
                "graph_edges": e.gnn_results["graph_edges"],
                "metrics": e.gnn_results["test_metrics"],
                "confusion_matrix": e.gnn_results["confusion_matrix"],
                "live_inference": False,
                "note": "Graph/GCN embeddings ARE used live in the DL/MLP model below via precomputed "
                        "per-policyholder embeddings; the GCN itself isn't re-run per request.",
            },
            "dl_mlp": {
                "label": "Deep Learning (MLP on tabular + graph + GCN-embedding features)",
                "metrics": e.dl_results["metrics"],
                "confusion_matrix": e.dl_results["confusion_matrix"],
                "comparison_ml_rf_auc": e.dl_results["comparison_ml_rf_auc"],
                "live_inference": True,
                "note": "Only available for policyholders with existing network history "
                        "(see dl_mlp_available flag on claim analysis).",
            },
            "nlp": {
                "label": "NLP (TF-IDF + Logistic Regression on claim description)",
                "metrics": e.nlp_results["classification_metrics"],
                "live_inference": True,
            },
        },
        "best_overall_model": "random_forest_ml (highest ROC-AUC among models with confirmed generalization; "
                               "NLP text-only classifier is close behind at 0.890 AUC)",
    }


@router.get("/genai/summary")
def genai_summary(request: Request, user=Depends(get_current_user)):
    e = request.app.state.engine
    return e.genai_results


@router.get("/genai/synthetic-claims")
def genai_synthetic_claims(request: Request, limit: int = 50, user=Depends(get_current_user)):
    import pandas as pd
    from ..scoring_engine import GENAI_SYNTHETIC_PATH
    synth = pd.read_csv(GENAI_SYNTHETIC_PATH).head(limit)
    return {"items": synth.to_dict(orient="records"), "total_available": len(pd.read_csv(GENAI_SYNTHETIC_PATH))}


@router.get("/agent/summary")
def agent_summary(request: Request, user=Depends(get_current_user)):
    e = request.app.state.engine
    return e.agent_summary


@router.get("/agent/adaptation-log")
def agent_adaptation_log(request: Request, user=Depends(get_current_user)):
    e = request.app.state.engine
    return {"items": e.agent_adapt_log}


@router.get("/agent/decisions")
def agent_decisions(request: Request, action: str = None, limit: int = 100,
                     user=Depends(get_current_user)):
    """Historical decision log from the actual agent.py run (1,500 claims
    processed with full perceive/reason/plan/act audit trail)."""
    e = request.app.state.engine
    items = e.agent_log
    if action:
        items = [i for i in items if i["action"] == action]
    return {"items": items[:limit], "total": len(items)}
