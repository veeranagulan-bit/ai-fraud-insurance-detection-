from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any


class LoginRequest(BaseModel):
    username: str
    password: str


class LoginResponse(BaseModel):
    token: str
    display_name: str
    role: str
    username: str


class NewClaimRequest(BaseModel):
    policyholder_id: str
    claim_type: str
    claim_amount: float = Field(gt=0)
    claim_description: str = Field(min_length=10, max_length=2000)
    claim_date: str
    claimant_age: float
    annual_income: float
    policy_tenure_months: float
    prior_claims_count: int = 0
    city: Optional[str] = "Unknown"
    gender: Optional[str] = "Other"
    occupation: Optional[str] = "Unknown"
    agent_id: Optional[str] = None
    bank_account: Optional[str] = None


class StatusChangeRequest(BaseModel):
    action: str  # APPROVE | REJECT | ESCALATE | START_INVESTIGATION | REQUEST_INFO
    user_name: str
    reason: Optional[str] = None


class AssignRequest(BaseModel):
    investigator_name: str
    user_name: str


class NoteRequest(BaseModel):
    author: str
    note: str
