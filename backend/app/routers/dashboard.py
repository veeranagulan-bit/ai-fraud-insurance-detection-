import json
from fastapi import APIRouter, Depends, Request

from ..database import get_conn
from .auth import get_current_user

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


@router.get("/summary")
def summary(user=Depends(get_current_user)):
    with get_conn() as conn:
        total = conn.execute("SELECT COUNT(*) c FROM claims").fetchone()["c"]
        by_status = {r["status"]: r["c"] for r in
                     conn.execute("SELECT status, COUNT(*) c FROM claims GROUP BY status")}
        analyzed = conn.execute(
            "SELECT last_analysis_json FROM claims WHERE last_analysis_json IS NOT NULL"
        ).fetchall()

    risk_counts = {"LOW": 0, "MEDIUM": 0, "HIGH": 0, "CRITICAL": 0}
    scores = []
    for r in analyzed:
        a = json.loads(r["last_analysis_json"])
        risk_counts[a["risk_level"]] = risk_counts.get(a["risk_level"], 0) + 1
        scores.append(a["fraud_probability"])

    avg_risk = round(sum(scores) / len(scores), 4) if scores else None

    return {
        "total_claims": total,
        "analyzed_claims": len(analyzed),
        "unanalyzed_claims": total - len(analyzed),
        "claims_by_status": {
            "PENDING_REVIEW": by_status.get("PENDING_REVIEW", 0),
            "APPROVED": by_status.get("APPROVED", 0),
            "REJECTED": by_status.get("REJECTED", 0),
            "ESCALATED": by_status.get("ESCALATED", 0),
            "UNDER_INVESTIGATION": by_status.get("UNDER_INVESTIGATION", 0),
        },
        "risk_distribution": risk_counts,
        "high_risk_or_critical_count": risk_counts["HIGH"] + risk_counts["CRITICAL"],
        "average_fraud_risk": avg_risk,
        "note": "Risk distribution/average only reflect claims that have been run through "
                "POST /api/claims/{id}/analyze at least once. Run analysis on more claims to "
                "populate this further, or call POST /api/dashboard/analyze-all (dev/demo helper).",
    }


@router.get("/claims-by-type")
def claims_by_type(user=Depends(get_current_user)):
    with get_conn() as conn:
        rows = conn.execute("SELECT claim_type, COUNT(*) c FROM claims GROUP BY claim_type").fetchall()
    return {"items": [{"claim_type": r["claim_type"], "count": r["c"]} for r in rows]}


@router.get("/claims-over-time")
def claims_over_time(user=Depends(get_current_user)):
    """Groups by claim_date's month for a trend chart. Uses substr since
    SQLite has no native date-trunc; claim_date is stored as YYYY-MM-DD."""
    with get_conn() as conn:
        rows = conn.execute("""
            SELECT substr(claim_date, 1, 7) AS month, COUNT(*) AS total,
                   SUM(CASE WHEN ground_truth_is_fraud = 1 THEN 1 ELSE 0 END) AS fraud_labeled
            FROM claims
            WHERE claim_date IS NOT NULL AND length(claim_date) >= 7
            GROUP BY month ORDER BY month
        """).fetchall()
    return {"items": [dict(r) for r in rows]}


@router.post("/analyze-all")
def analyze_all(request: Request, limit: int = 200, user=Depends(get_current_user)):
    """Demo/dev convenience: runs live AI analysis on up to `limit`
    not-yet-analyzed claims so dashboard charts have data to show without
    manually opening 6,000 claims one at a time. Uses the same real
    scoring engine as POST /api/claims/{id}/analyze."""
    engine = request.app.state.engine
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM claims WHERE last_analysis_json IS NULL LIMIT ?", (limit,)
        ).fetchall()
        for row in rows:
            result = engine.analyze_claim(dict(row))
            conn.execute(
                "UPDATE claims SET last_analysis_json = ? WHERE claim_id = ?",
                (json.dumps(result), row["claim_id"]),
            )
    return {"analyzed": len(rows)}
