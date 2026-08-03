from fastapi import APIRouter, Depends, Query
from typing import Optional

from ..database import get_conn
from .auth import get_current_user

router = APIRouter(prefix="/api/audit", tags=["audit"])


@router.get("")
def audit_log(
    claim_id: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
    user=Depends(get_current_user),
):
    offset = (page - 1) * page_size
    where, params = "", []
    if claim_id:
        where = "WHERE claim_id = ?"
        params.append(claim_id)
    with get_conn() as conn:
        total = conn.execute(f"SELECT COUNT(*) c FROM audit_log {where}", params).fetchone()["c"]
        rows = conn.execute(
            f"SELECT * FROM audit_log {where} ORDER BY created_at DESC LIMIT ? OFFSET ?",
            params + [page_size, offset],
        ).fetchall()
    return {"items": [dict(r) for r in rows], "total": total, "page": page, "page_size": page_size}
