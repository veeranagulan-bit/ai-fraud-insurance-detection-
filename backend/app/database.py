"""
database.py
===========
SQLite persistence for everything that is genuinely STATEFUL and did not
exist anywhere in the original fraud_project deliverable: claim workflow
status, investigation case notes, assignment, and the audit trail.

This is real, working persistence (not a mock) — actions taken through the
API (approve/escalate/reject/assign/note) are durably written here and will
be reflected on next read.

Design note: fraud_project's 6,000 historical claims (data/processed/
claims_clean.csv) are seeded into `claims` on first startup so the app has
realistic data to explore immediately. New claims submitted via the API are
inserted the same way. is_fraud (ground truth) exists only for the seeded
historical/synthetic dataset and is never shown to the analyst UI as a
"score" — only real model outputs are.
"""
import sqlite3
import os
import json
from pathlib import Path
from contextlib import contextmanager
from datetime import datetime, timezone

DB_PATH = Path(os.environ.get("APP_DB_PATH", Path(__file__).resolve().parent / "fraud_app.db"))

SCHEMA = """
CREATE TABLE IF NOT EXISTS claims (
    claim_id TEXT PRIMARY KEY,
    policyholder_id TEXT,
    claim_type TEXT,
    claim_date TEXT,
    claimant_age REAL,
    annual_income REAL,
    policy_tenure_months REAL,
    claim_amount REAL,
    prior_claims_count INTEGER,
    city TEXT,
    gender TEXT,
    occupation TEXT,
    agent_id TEXT,
    bank_account TEXT,
    claim_description TEXT,
    claim_to_income_ratio REAL,
    tenure_bucket TEXT,
    claim_dow INTEGER,
    claim_month INTEGER,
    is_high_value_claim INTEGER,
    desc_length INTEGER,
    desc_word_count INTEGER,
    ground_truth_is_fraud INTEGER,      -- only present for seeded historical/synthetic data
    source TEXT DEFAULT 'historical',   -- 'historical' | 'submitted'
    status TEXT DEFAULT 'PENDING_REVIEW',
    investigation_status TEXT DEFAULT 'NONE',
    assigned_investigator TEXT,
    last_analysis_json TEXT,
    created_at TEXT,
    updated_at TEXT
);

CREATE TABLE IF NOT EXISTS investigation_notes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    claim_id TEXT,
    author TEXT,
    note TEXT,
    created_at TEXT
);

CREATE TABLE IF NOT EXISTS audit_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    claim_id TEXT,
    user_name TEXT,
    action TEXT,
    previous_status TEXT,
    new_status TEXT,
    description TEXT,
    created_at TEXT
);

CREATE TABLE IF NOT EXISTS users (
    username TEXT PRIMARY KEY,
    password_hash TEXT,
    display_name TEXT,
    role TEXT
);
"""

STATUS_VALUES = {"PENDING_REVIEW", "APPROVED", "REJECTED", "ESCALATED", "UNDER_INVESTIGATION"}


@contextmanager
def get_conn():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()


def now_iso():
    return datetime.now(timezone.utc).isoformat()


def init_db(claims_csv_path: Path):
    """Creates tables (if needed) and seeds historical claims + demo users
    on first run only — safe to call on every startup."""
    with get_conn() as conn:
        conn.executescript(SCHEMA)
        count = conn.execute("SELECT COUNT(*) AS c FROM claims").fetchone()["c"]
        if count == 0:
            import pandas as pd
            df = pd.read_csv(claims_csv_path)
            ts = now_iso()
            rows = []
            for r in df.itertuples(index=False):
                rows.append((
                    r.claim_id, r.policyholder_id, r.claim_type, r.claim_date, r.claimant_age,
                    r.annual_income, r.policy_tenure_months, r.claim_amount, r.prior_claims_count,
                    r.city, r.gender, r.occupation, r.agent_id, r.bank_account, r.claim_description,
                    r.claim_to_income_ratio, r.tenure_bucket, r.claim_dow, r.claim_month,
                    r.is_high_value_claim, r.desc_length, r.desc_word_count, int(r.is_fraud),
                    "historical", "PENDING_REVIEW", "NONE", None, None, ts, ts,
                ))
            conn.executemany("""
                INSERT INTO claims (
                    claim_id, policyholder_id, claim_type, claim_date, claimant_age, annual_income,
                    policy_tenure_months, claim_amount, prior_claims_count, city, gender, occupation,
                    agent_id, bank_account, claim_description, claim_to_income_ratio, tenure_bucket,
                    claim_dow, claim_month, is_high_value_claim, desc_length, desc_word_count,
                    ground_truth_is_fraud, source, status, investigation_status,
                    assigned_investigator, last_analysis_json, created_at, updated_at
                ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
            """, rows)

        user_count = conn.execute("SELECT COUNT(*) AS c FROM users").fetchone()["c"]
        if user_count == 0:
            # Demo accounts — plaintext-equivalent for this prototype DB only.
            # See auth.py: passwords are hashed with sha256 before storage/compare.
            import hashlib
            demo_users = [
                ("analyst@fraudguard.ai", "analyst123", "Priya Sharma", "Fraud Analyst"),
                ("investigator@fraudguard.ai", "investigate123", "Rahul Verma", "Investigator"),
                ("admin@fraudguard.ai", "admin123", "Admin User", "Admin"),
            ]
            for username, pw, name, role in demo_users:
                pw_hash = hashlib.sha256(pw.encode()).hexdigest()
                conn.execute(
                    "INSERT INTO users (username, password_hash, display_name, role) VALUES (?,?,?,?)",
                    (username, pw_hash, name, role),
                )


def log_audit(conn, claim_id, user_name, action, previous_status, new_status, description):
    conn.execute(
        "INSERT INTO audit_log (claim_id, user_name, action, previous_status, new_status, description, created_at) "
        "VALUES (?,?,?,?,?,?,?)",
        (claim_id, user_name, action, previous_status, new_status, description, now_iso()),
    )
