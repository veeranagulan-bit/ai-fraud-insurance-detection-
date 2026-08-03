import json
from fastapi import APIRouter, Depends, Query
from typing import Optional

from ..database import get_conn
from .auth import get_current_user

router = APIRouter(prefix="/api/investigations", tags=["investigations"])

QUEUE_STATUSES = ("ESCALATED", "UNDER_INVESTIGATION")


@router.get("/queue")
def queue(
    status: Optional[str] = Query(None, description="ESCALATED | UNDER_INVESTIGATION"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=200),
    user=Depends(get_current_user),
):
    statuses = (status,) if status else QUEUE_STATUSES
    placeholders = ",".join("?" for _ in statuses)
    offset = (page - 1) * page_size
    with get_conn() as conn:
        total = conn.execute(
            f"SELECT COUNT(*) c FROM claims WHERE status IN ({placeholders})", statuses
        ).fetchone()["c"]
        rows = conn.execute(
            f"SELECT * FROM claims WHERE status IN ({placeholders}) ORDER BY updated_at DESC LIMIT ? OFFSET ?",
            list(statuses) + [page_size, offset],
        ).fetchall()

    items = []
    for r in rows:
        d = dict(r)
        d["last_analysis"] = json.loads(d["last_analysis_json"]) if d["last_analysis_json"] else None
        d.pop("last_analysis_json", None)
        d.pop("ground_truth_is_fraud", None)
        items.append(d)

    return {"items": items, "total": total, "page": page, "page_size": page_size}


@router.get("/counts")
def counts(user=Depends(get_current_user)):
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT status, COUNT(*) c FROM claims WHERE status IN (?, ?) GROUP BY status",
            QUEUE_STATUSES,
        ).fetchall()
    return {r["status"]: r["c"] for r in rows}
