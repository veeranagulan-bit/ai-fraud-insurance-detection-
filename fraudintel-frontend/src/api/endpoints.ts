import { client } from './client';
import axios from 'axios';
import type {
  LoginResponse, ClaimsListResponse, Claim, AnalysisResult, ClaimEvent, ClaimNetwork,
  DashboardSummary, ClaimsByType, ClaimsOverTime, InvestigationCounts, ModelPerformance,
  GenAISummary, SyntheticClaim, AgentSummary, AgentAdaptationRound, AgentDecision,
  NewClaimPayload, AuditEntry,
} from './types';
import {
  MOCK_CLAIMS, MOCK_SUMMARY, MOCK_BY_TYPE, MOCK_OVER_TIME,
  MOCK_MODEL_PERFORMANCE, MOCK_GENAI_SUMMARY, MOCK_AGENT_SUMMARY, MOCK_AUDIT_LOG
} from './mockFallback';

// Helper to fall back to mock data if backend server is unreachable (e.g. static GitHub Pages demo)
async function withFallback<T>(fn: () => Promise<T>, mockValue: T | (() => T)): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    if (axios.isAxiosError(err) && (!err.response || err.code === 'ERR_NETWORK')) {
      console.warn('Backend server unreachable. Using Demo Mode mock data.');
      return typeof mockValue === 'function' ? (mockValue as () => T)() : mockValue;
    }
    throw err;
  }
}

// ---- Auth ----
export const login = (username: string, password: string) =>
  withFallback(
    () => client.post<LoginResponse>('/api/auth/login', { username, password }).then((r) => r.data),
    {
      token: 'demo-token-123',
      display_name: username.split('@')[0].toUpperCase() || 'Demo Analyst',
      role: 'Analyst',
      username: username || 'analyst@fraudguard.ai'
    }
  );

export const logout = () =>
  withFallback(
    () => client.post('/api/auth/logout').then((r) => r.data),
    { ok: true }
  );

// ---- Dashboard ----
export const getDashboardSummary = () =>
  withFallback(
    () => client.get<DashboardSummary>('/api/dashboard/summary').then((r) => r.data),
    MOCK_SUMMARY
  );

export const getClaimsByType = () =>
  withFallback(
    () => client.get<ClaimsByType>('/api/dashboard/claims-by-type').then((r) => r.data),
    MOCK_BY_TYPE
  );

export const getClaimsOverTime = () =>
  withFallback(
    () => client.get<ClaimsOverTime>('/api/dashboard/claims-over-time').then((r) => r.data),
    MOCK_OVER_TIME
  );

export const analyzeAll = (limit = 200) =>
  withFallback(
    () => client.post<{ analyzed: number }>(`/api/dashboard/analyze-all?limit=${limit}`).then((r) => r.data),
    { analyzed: 4 }
  );

// ---- Claims ----
export interface ClaimsQuery {
  q?: string;
  status?: string;
  risk_level?: string;
  claim_type?: string;
  page?: number;
  page_size?: number;
}

export const listClaims = (params: ClaimsQuery) =>
  withFallback(
    () => client.get<ClaimsListResponse>('/api/claims', { params }).then((r) => r.data),
    () => {
      let filtered = [...MOCK_CLAIMS];
      if (params.q) {
        const query = params.q.toLowerCase();
        filtered = filtered.filter(
          (c) => c.claim_id.toLowerCase().includes(query) || c.policyholder_id.toLowerCase().includes(query)
        );
      }
      if (params.status) {
        filtered = filtered.filter((c) => c.status === params.status);
      }
      return {
        items: filtered,
        total: filtered.length,
        page: params.page || 1,
        page_size: params.page_size || 20
      };
    }
  );

export const getClaim = (claimId: string) =>
  withFallback(
    () => client.get<Claim>(`/api/claims/${claimId}`).then((r) => r.data),
    () => MOCK_CLAIMS.find((c) => c.claim_id === claimId) || MOCK_CLAIMS[0]
  );

export const submitClaim = (payload: NewClaimPayload) =>
  withFallback(
    () => client.post<{ claim_id: string; status: string; message: string }>('/api/claims', payload).then((r) => r.data),
    { claim_id: 'CLM-2026-NEW', status: 'PENDING_REVIEW', message: 'Claim submitted successfully (Demo Mode).' }
  );

export const analyzeClaim = (claimId: string) =>
  withFallback(
    () => client.post<AnalysisResult>(`/api/claims/${claimId}/analyze`).then((r) => r.data),
    MOCK_CLAIMS[0].last_analysis!
  );

export const getClaimEvents = (claimId: string) =>
  withFallback(
    () => client.get<{ claim_id: string; events: ClaimEvent[] }>(`/api/claims/${claimId}/events`).then((r) => r.data),
    {
      claim_id: claimId,
      events: [
        { step: 1, event_type: "POLICY_PURCHASE", event_time: "2025-11-15", amount_at_step: 0, flagged: false },
        { step: 2, event_type: "CLAIM_FILED", event_time: "2026-07-28", amount_at_step: 24500, flagged: true }
      ]
    }
  );

export const getClaimNetwork = (claimId: string) =>
  withFallback(
    () => client.get<ClaimNetwork>(`/api/claims/${claimId}/network`).then((r) => r.data),
    {
      claim_id: claimId,
      policyholder_id: "POL-8821",
      neighbors: [
        { neighbor_policyholder_id: "POL-3310", relationship_types: ["SHARED_AGENT", "SHARED_BANK_ACCOUNT"] }
      ],
      graph_features: { degree: 4, pagerank: 0.082, community_id: 12 },
      is_ring_member: true
    }
  );

export type ClaimAction = 'APPROVE' | 'REJECT' | 'ESCALATE' | 'START_INVESTIGATION' | 'REQUEST_INFO';

export const changeClaimStatus = (claimId: string, action: ClaimAction, userName: string, reason?: string) =>
  withFallback(
    () =>
      client
        .post<{ claim_id: string; status: string }>(`/api/claims/${claimId}/status`, {
          action,
          user_name: userName,
          reason,
        })
        .then((r) => r.data),
    { claim_id: claimId, status: action === 'APPROVE' ? 'APPROVED' : 'ESCALATED' }
  );

export const assignInvestigator = (claimId: string, investigatorName: string, userName: string) =>
  withFallback(
    () =>
      client
        .post<{ claim_id: string; assigned_investigator: string }>(`/api/claims/${claimId}/assign`, {
          investigator_name: investigatorName,
          user_name: userName,
        })
        .then((r) => r.data),
    { claim_id: claimId, assigned_investigator: investigatorName }
  );

export const addNote = (claimId: string, author: string, note: string) =>
  withFallback(
    () => client.post<{ ok: boolean }>(`/api/claims/${claimId}/notes`, { author, note }).then((r) => r.data),
    { ok: true }
  );

// ---- Investigations ----
export const getInvestigationQueue = (status?: string, page = 1, page_size = 20) =>
  withFallback(
    () =>
      client
        .get<ClaimsListResponse>('/api/investigations/queue', { params: { status, page, page_size } })
        .then((r) => r.data),
    {
      items: MOCK_CLAIMS.filter((c) => c.status === 'ESCALATED' || c.status === 'UNDER_INVESTIGATION'),
      total: 2,
      page: 1,
      page_size: 20
    }
  );

export const getInvestigationCounts = () =>
  withFallback(
    () => client.get<InvestigationCounts>('/api/investigations/counts').then((r) => r.data),
    { ESCALATED: 115, UNDER_INVESTIGATION: 145 }
  );

// ---- Intelligence ----
export const getModelPerformance = () =>
  withFallback(
    () => client.get<ModelPerformance>('/api/models/performance').then((r) => r.data),
    MOCK_MODEL_PERFORMANCE
  );

export const getGenAISummary = () =>
  withFallback(
    () => client.get<GenAISummary>('/api/genai/summary').then((r) => r.data),
    MOCK_GENAI_SUMMARY
  );

export const getSyntheticClaims = (limit = 50) =>
  withFallback(
    () =>
      client
        .get<{ items: SyntheticClaim[]; total_available: number }>('/api/genai/synthetic-claims', { params: { limit } })
        .then((r) => r.data),
    {
      items: [
        { claim_id: "SYN-001", claim_type: "AUTO_COLLISION", claim_amount: 15400, risk_score: 0.92 },
        { claim_id: "SYN-002", claim_type: "PROPERTY_THEFT", claim_amount: 8200, risk_score: 0.85 }
      ],
      total_available: 2
    }
  );

export const getAgentSummary = () =>
  withFallback(
    () => client.get<AgentSummary>('/api/agent/summary').then((r) => r.data),
    MOCK_AGENT_SUMMARY
  );

export const getAgentAdaptationLog = () =>
  withFallback(
    () => client.get<{ items: AgentAdaptationRound[] }>('/api/agent/adaptation-log').then((r) => r.data),
    {
      items: [
        {
          round: 1,
          batch_size: 100,
          n_auto_approve: 72,
          n_escalate: 18,
          n_reject: 10,
          missed_fraud_in_approved: 1,
          false_escalations: 2,
          threshold_escalate_before: 0.65,
          threshold_escalate_after: 0.70,
          threshold_reject: 0.85,
          adaptation_reason: "Adjusted threshold upward after false escalation audit."
        }
      ]
    }
  );

export const getAgentDecisions = (action?: string, limit = 100) =>
  withFallback(
    () =>
      client
        .get<{ items: AgentDecision[]; total: number }>('/api/agent/decisions', { params: { action, limit } })
        .then((r) => r.data),
    {
      items: [
        {
          claim_id: "CLM-2026-9104",
          timestamp: "2026-07-28T10:14:00Z",
          combined_score: 0.89,
          ml_score: 0.87,
          nlp_score: 0.91,
          is_ring_member: true,
          confidence: "high",
          action: "ESCALATE",
          explanation: ["High ring risk score", "High claim to income ratio"],
          ground_truth_is_fraud: 1,
          plan_steps_executed: ["Check ML Score", "Run GNN Ring Lookup", "Analyze NLP Narrative", "Formulate Decision"]
        }
      ],
      total: 1
    }
  );

// ---- Audit ----
export const getAuditLog = (claimId?: string, page = 1, page_size = 50) =>
  withFallback(
    () =>
      client
        .get<{ items: AuditEntry[]; total: number; page: number; page_size: number }>('/api/audit', {
          params: { claim_id: claimId, page, page_size },
        })
        .then((r) => r.data),
    {
      items: MOCK_AUDIT_LOG,
      total: MOCK_AUDIT_LOG.length,
      page: 1,
      page_size: 50
    }
  );
