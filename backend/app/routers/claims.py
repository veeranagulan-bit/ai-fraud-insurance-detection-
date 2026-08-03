import json
from datetime import date
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request

from ..database import get_conn, log_audit, now_iso, STATUS_VALUES
from ..schemas import NewClaimRequest, StatusChangeRequest, AssignRequest, NoteRequest
from .auth import get_current_user

router = APIRouter(prefix="/api/claims", tags=["claims"])


def _row_to_dict(row):
    d = dict(row)
    if d.get("last_analysis_json"):
        d["last_analysis"] = json.loads(d["last_analysis_json"])
    else:
        d["last_analysis"] = None
    d.pop("last_analysis_json", None)
    d.pop("ground_truth_is_fraud", None)  # never expose ground-truth label to the UI as if it were a "score"
    return d


@router.get("")
def list_claims(
    q: Optional[str] = Query(None, description="search claim_id / policyholder_id / agent_id"),
    status: Optional[str] = Query(None),
    risk_level: Optional[str] = Query(None, description="LOW|MEDIUM|HIGH|CRITICAL, based on last analysis"),
    claim_type: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=200),
    user=Depends(get_current_user),
):
    offset = (page - 1) * page_size
    clauses, params = [], []
    if q:
        clauses.append("(claim_id LIKE ? OR policyholder_id LIKE ? OR agent_id LIKE ?)")
        params += [f"%{q}%", f"%{q}%", f"%{q}%"]
    if status:
        clauses.append("status = ?")
        params.append(status)
    if claim_type:
        clauses.append("claim_type = ?")
        params.append(claim_type)
    where = f"WHERE {' AND '.join(clauses)}" if clauses else ""

    with get_conn() as conn:
        total = conn.execute(f"SELECT COUNT(*) c FROM claims {where}", params).fetchone()["c"]
        rows = conn.execute(
            f"SELECT * FROM claims {where} ORDER BY created_at DESC LIMIT ? OFFSET ?",
            params + [page_size, offset],
        ).fetchall()

    items = [_row_to_dict(r) for r in rows]
    if risk_level:
        items = [i for i in items if i["last_analysis"] and i["last_analysis"]["risk_level"] == risk_level]

    return {"items": items, "total": total, "page": page, "page_size": page_size}


@router.get("/{claim_id}")
def get_claim(claim_id: str, user=Depends(get_current_user)):
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM claims WHERE claim_id = ?", (claim_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Claim not found.")
        notes = conn.execute(
            "SELECT id, author, note, created_at FROM investigation_notes WHERE claim_id = ? ORDER BY created_at",
            (claim_id,),
        ).fetchall()
        audit = conn.execute(
            "SELECT * FROM audit_log WHERE claim_id = ? ORDER BY created_at DESC", (claim_id,)
        ).fetchall()
    claim = _row_to_dict(row)
    claim["notes"] = [dict(n) for n in notes]
    claim["audit_history"] = [dict(a) for a in audit]
    return claim


@router.post("", status_code=201)
def submit_claim(payload: NewClaimRequest, request: Request, user=Depends(get_current_user)):
    with get_conn() as conn:
        seq = conn.execute("SELECT COUNT(*) c FROM claims").fetchone()["c"] + 1
    claim_id = f"CLM{600000 + seq}"

    desc = payload.claim_description
    claim_to_income_ratio = payload.claim_amount / max(payload.annual_income, 1)
    tenure_bucket = (
        "<3mo(new)" if payload.policy_tenure_months < 3 else
        "3-12mo" if payload.policy_tenure_months < 12 else
        "1-3yr" if payload.policy_tenure_months < 36 else "3yr+"
    )
    claim_date = payload.claim_date
    dow, month = 0, 1
    try:
        d = date.fromisoformat(claim_date)
        dow, month = d.weekday(), d.month
    except ValueError:
        pass

    ts = now_iso()
    with get_conn() as conn:
        conn.execute("""
            INSERT INTO claims (
                claim_id, policyholder_id, claim_type, claim_date, claimant_age, annual_income,
                policy_tenure_months, claim_amount, prior_claims_count, city, gender, occupation,
                agent_id, bank_account, claim_description, claim_to_income_ratio, tenure_bucket,
                claim_dow, claim_month, is_high_value_claim, desc_length, desc_word_count,
                ground_truth_is_fraud, source, status, investigation_status,
                assigned_investigator, last_analysis_json, created_at, updated_at
            ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
        """, (
            claim_id, payload.policyholder_id, payload.claim_type, claim_date, payload.claimant_age,
            payload.annual_income, payload.policy_tenure_months, payload.claim_amount,
            payload.prior_claims_count, payload.city, payload.gender, payload.occupation,
            payload.agent_id, payload.bank_account, desc, claim_to_income_ratio, tenure_bucket,
            dow, month, int(payload.claim_amount > 100000), len(desc), len(desc.split()),
            None, "submitted", "PENDING_REVIEW", "NONE", None, None, ts, ts,
        ))
        log_audit(conn, claim_id, user["display_name"], "CLAIM_SUBMITTED", None, "PENDING_REVIEW",
                   f"New claim submitted by {user['display_name']}.")
    return {"claim_id": claim_id, "status": "PENDING_REVIEW", "message": "Claim submitted successfully."}


@router.post("/{claim_id}/analyze")
def analyze_claim(claim_id: str, request: Request, user=Depends(get_current_user)):
    engine = request.app.state.engine
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM claims WHERE claim_id = ?", (claim_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Claim not found.")
        claim_dict = dict(row)

    result = engine.analyze_claim(claim_dict)

    ts = now_iso()
    with get_conn() as conn:
        conn.execute(
            "UPDATE claims SET last_analysis_json = ?, updated_at = ? WHERE claim_id = ?",
            (json.dumps(result), ts, claim_id),
        )
        log_audit(conn, claim_id, user["display_name"], "AI_ANALYSIS_RUN", row["status"], row["status"],
                   f"AI analysis run: risk={result['risk_level']} ({result['fraud_probability']*100:.1f}%), "
                   f"recommended action={result['recommended_action']}.")
    return result


@router.get("/{claim_id}/events")
def get_claim_events(claim_id: str, request: Request, user=Depends(get_current_user)):
    engine = request.app.state.engine
    return {"claim_id": claim_id, "events": engine.event_sequence(claim_id)}


@router.get("/{claim_id}/network")
def get_claim_network(claim_id: str, request: Request, user=Depends(get_current_user)):
    engine = request.app.state.engine
    with get_conn() as conn:
        row = conn.execute("SELECT policyholder_id FROM claims WHERE claim_id = ?", (claim_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Claim not found.")
    neighbors = engine.network_neighbors(row["policyholder_id"])
    graph_info = engine.graph_lookup(row["policyholder_id"])
    return {"claim_id": claim_id, "policyholder_id": row["policyholder_id"],
            "neighbors": neighbors, "graph_features": graph_info["graph_features"],
            "is_ring_member": graph_info["is_ring_member"]}


@router.post("/{claim_id}/status")
def change_status(claim_id: str, payload: StatusChangeRequest, user=Depends(get_current_user)):
    action_map = {
        "APPROVE": "APPROVED",
        "REJECT": "REJECTED",
        "ESCALATE": "ESCALATED",
        "START_INVESTIGATION": "UNDER_INVESTIGATION",
        "REQUEST_INFO": "PENDING_REVIEW",
    }
    if payload.action not in action_map:
        raise HTTPException(status_code=400, detail=f"Unknown action '{payload.action}'.")
    new_status = action_map[payload.action]

    with get_conn() as conn:
        row = conn.execute("SELECT status FROM claims WHERE claim_id = ?", (claim_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Claim not found.")
        old_status = row["status"]
        conn.execute(
            "UPDATE claims SET status = ?, updated_at = ? WHERE claim_id = ?",
            (new_status, now_iso(), claim_id),
        )
        desc = f"{payload.user_name} changed claim status from {old_status} to {new_status}."
        if payload.reason:
            desc += f" Reason: {payload.reason}"
        log_audit(conn, claim_id, payload.user_name, payload.action, old_status, new_status, desc)

    return {"claim_id": claim_id, "status": new_status}


@router.post("/{claim_id}/assign")
def assign_investigator(claim_id: str, payload: AssignRequest, user=Depends(get_current_user)):
    with get_conn() as conn:
        row = conn.execute("SELECT status FROM claims WHERE claim_id = ?", (claim_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Claim not found.")
        conn.execute(
            "UPDATE claims SET assigned_investigator = ?, investigation_status = 'ASSIGNED', updated_at = ? "
            "WHERE claim_id = ?",
            (payload.investigator_name, now_iso(), claim_id),
        )
        log_audit(conn, claim_id, payload.user_name, "ASSIGN_INVESTIGATOR", row["status"], row["status"],
                   f"Assigned to investigator {payload.investigator_name}.")
    return {"claim_id": claim_id, "assigned_investigator": payload.investigator_name}


@router.post("/{claim_id}/notes")
def add_note(claim_id: str, payload: NoteRequest, user=Depends(get_current_user)):
    with get_conn() as conn:
        exists = conn.execute("SELECT 1 FROM claims WHERE claim_id = ?", (claim_id,)).fetchone()
        if not exists:
            raise HTTPException(status_code=404, detail="Claim not found.")
        conn.execute(
            "INSERT INTO investigation_notes (claim_id, author, note, created_at) VALUES (?,?,?,?)",
            (claim_id, payload.author, payload.note, now_iso()),
        )
        log_audit(conn, claim_id, payload.author, "NOTE_ADDED", None, None, f"Note added: \"{payload.note[:80]}\"")
    return {"ok": True}
