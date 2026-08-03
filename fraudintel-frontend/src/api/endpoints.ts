import { client } from './client';
import type {
  LoginResponse, ClaimsListResponse, Claim, AnalysisResult, ClaimEvent, ClaimNetwork,
  DashboardSummary, ClaimsByType, ClaimsOverTime, InvestigationCounts, ModelPerformance,
  GenAISummary, SyntheticClaim, AgentSummary, AgentAdaptationRound, AgentDecision,
  NewClaimPayload, AuditEntry,
} from './types';

// ---- Auth ----
export const login = (username: string, password: string) =>
  client.post<LoginResponse>('/api/auth/login', { username, password }).then((r) => r.data);

export const logout = () => client.post('/api/auth/logout').then((r) => r.data);

// ---- Dashboard ----
export const getDashboardSummary = () =>
  client.get<DashboardSummary>('/api/dashboard/summary').then((r) => r.data);

export const getClaimsByType = () =>
  client.get<ClaimsByType>('/api/dashboard/claims-by-type').then((r) => r.data);

export const getClaimsOverTime = () =>
  client.get<ClaimsOverTime>('/api/dashboard/claims-over-time').then((r) => r.data);

export const analyzeAll = (limit = 200) =>
  client.post<{ analyzed: number }>(`/api/dashboard/analyze-all?limit=${limit}`).then((r) => r.data);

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
  client.get<ClaimsListResponse>('/api/claims', { params }).then((r) => r.data);

export const getClaim = (claimId: string) =>
  client.get<Claim>(`/api/claims/${claimId}`).then((r) => r.data);

export const submitClaim = (payload: NewClaimPayload) =>
  client.post<{ claim_id: string; status: string; message: string }>('/api/claims', payload).then((r) => r.data);

export const analyzeClaim = (claimId: string) =>
  client.post<AnalysisResult>(`/api/claims/${claimId}/analyze`).then((r) => r.data);

export const getClaimEvents = (claimId: string) =>
  client.get<{ claim_id: string; events: ClaimEvent[] }>(`/api/claims/${claimId}/events`).then((r) => r.data);

export const getClaimNetwork = (claimId: string) =>
  client.get<ClaimNetwork>(`/api/claims/${claimId}/network`).then((r) => r.data);

export type ClaimAction = 'APPROVE' | 'REJECT' | 'ESCALATE' | 'START_INVESTIGATION' | 'REQUEST_INFO';

export const changeClaimStatus = (claimId: string, action: ClaimAction, userName: string, reason?: string) =>
  client
    .post<{ claim_id: string; status: string }>(`/api/claims/${claimId}/status`, {
      action,
      user_name: userName,
      reason,
    })
    .then((r) => r.data);

export const assignInvestigator = (claimId: string, investigatorName: string, userName: string) =>
  client
    .post<{ claim_id: string; assigned_investigator: string }>(`/api/claims/${claimId}/assign`, {
      investigator_name: investigatorName,
      user_name: userName,
    })
    .then((r) => r.data);

export const addNote = (claimId: string, author: string, note: string) =>
  client.post<{ ok: boolean }>(`/api/claims/${claimId}/notes`, { author, note }).then((r) => r.data);

// ---- Investigations ----
export const getInvestigationQueue = (status?: string, page = 1, page_size = 20) =>
  client
    .get<ClaimsListResponse>('/api/investigations/queue', { params: { status, page, page_size } })
    .then((r) => r.data);

export const getInvestigationCounts = () =>
  client.get<InvestigationCounts>('/api/investigations/counts').then((r) => r.data);

// ---- Intelligence: model performance / GenAI / Agentic AI ----
export const getModelPerformance = () =>
  client.get<ModelPerformance>('/api/models/performance').then((r) => r.data);

export const getGenAISummary = () => client.get<GenAISummary>('/api/genai/summary').then((r) => r.data);

export const getSyntheticClaims = (limit = 50) =>
  client
    .get<{ items: SyntheticClaim[]; total_available: number }>('/api/genai/synthetic-claims', { params: { limit } })
    .then((r) => r.data);

export const getAgentSummary = () => client.get<AgentSummary>('/api/agent/summary').then((r) => r.data);

export const getAgentAdaptationLog = () =>
  client.get<{ items: AgentAdaptationRound[] }>('/api/agent/adaptation-log').then((r) => r.data);

export const getAgentDecisions = (action?: string, limit = 100) =>
  client
    .get<{ items: AgentDecision[]; total: number }>('/api/agent/decisions', { params: { action, limit } })
    .then((r) => r.data);

// ---- Audit ----
export const getAuditLog = (claimId?: string, page = 1, page_size = 50) =>
  client
    .get<{ items: AuditEntry[]; total: number; page: number; page_size: number }>('/api/audit', {
      params: { claim_id: claimId, page, page_size },
    })
    .then((r) => r.data);
