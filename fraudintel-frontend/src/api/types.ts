// Types mirror the ACTUAL backend response shapes verified against
// backend/app/schemas.py, database.py, scoring_engine.py and every router.
// No fields here are invented.

export type ClaimStatus =
  | 'PENDING_REVIEW'
  | 'APPROVED'
  | 'REJECTED'
  | 'ESCALATED'
  | 'UNDER_INVESTIGATION';

export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface LoginResponse {
  token: string;
  display_name: string;
  role: string;
  username: string;
}

export interface AnalysisResult {
  fraud_probability: number;
  risk_level: RiskLevel;
  component_scores: {
    ml: number;
    nlp: number;
    dl_mlp: number | null;
    dl_mlp_available: boolean;
  };
  is_ring_member: boolean;
  graph_features: Record<string, number> | null;
  network_data_available: boolean;
  suspicious_keywords: string[];
  confidence: 'high' | 'low';
  recommended_action: 'AUTO_APPROVE' | 'ESCALATE_TO_INVESTIGATOR' | 'REJECT_PENDING_HUMAN_SIGNOFF';
  explanation_factors: string[];
}

export interface Claim {
  claim_id: string;
  policyholder_id: string;
  claim_type: string;
  claim_date: string;
  claimant_age: number;
  annual_income: number;
  policy_tenure_months: number;
  claim_amount: number;
  prior_claims_count: number;
  city: string;
  gender: string;
  occupation: string;
  agent_id: string | null;
  bank_account: string | null;
  claim_description: string;
  claim_to_income_ratio: number;
  tenure_bucket: string;
  claim_dow: number;
  claim_month: number;
  is_high_value_claim: number;
  desc_length: number;
  desc_word_count: number;
  source: 'historical' | 'submitted';
  status: ClaimStatus;
  investigation_status: string;
  assigned_investigator: string | null;
  created_at: string;
  updated_at: string;
  last_analysis: AnalysisResult | null;
  notes?: InvestigationNote[];
  audit_history?: AuditEntry[];
}

export interface InvestigationNote {
  id: number;
  claim_id: string;
  author: string;
  note: string;
  created_at: string;
}

export interface AuditEntry {
  id: number;
  claim_id: string;
  user_name: string;
  action: string;
  previous_status: string | null;
  new_status: string | null;
  description: string;
  created_at: string;
}

export interface ClaimsListResponse {
  items: Claim[];
  total: number;
  page: number;
  page_size: number;
}

export interface DashboardSummary {
  total_claims: number;
  analyzed_claims: number;
  unanalyzed_claims: number;
  claims_by_status: Record<string, number>;
  risk_distribution: Record<RiskLevel, number>;
  high_risk_or_critical_count: number;
  average_fraud_risk: number | null;
  note: string;
}

export interface ClaimsByType {
  items: { claim_type: string; count: number }[];
}

export interface ClaimsOverTime {
  items: { month: string; total: number; fraud_labeled: number }[];
}

export interface ClaimEvent {
  step: number;
  event_type: string;
  event_time: string;
  amount_at_step: number;
  flagged: boolean;
}

export interface NetworkNeighbor {
  neighbor_policyholder_id: string;
  relationship_types: string[];
}

export interface ClaimNetwork {
  claim_id: string;
  policyholder_id: string;
  neighbors: NetworkNeighbor[];
  graph_features: Record<string, number> | null;
  is_ring_member: boolean;
}

export interface InvestigationCounts {
  ESCALATED?: number;
  UNDER_INVESTIGATION?: number;
}

export interface ModelPerformance {
  scope: string;
  models: {
    random_forest_ml: ModelBlock;
    logistic_regression_ml: ModelBlock;
    rnn: ModelBlock;
    gnn: ModelBlock;
    dl_mlp: ModelBlock;
    nlp: ModelBlock;
  };
  best_overall_model: string;
}

export type ConfusionMatrix = number[][] | { tp: number; tn: number; fp: number; fn: number };

export interface ModelBlock {
  label: string;
  metrics: Record<string, number>;
  confusion_matrix?: ConfusionMatrix;
  top_features?: [string, number][];
  live_inference: boolean;
  note?: string;
  architecture?: string;
  graph_nodes?: number;
  graph_edges?: number;
  loss_history?: number[];
  comparison_ml_rf_auc?: number;
}

export interface GenAISummary {
  n_synthetic_generated: number;
  sample_synthetic_texts: string[];
  stress_test_detection_rate_on_novel_synth_fraud: number;
  stress_test_mean_predicted_probability: number;
  baseline_metrics_real_data_only: Record<string, number>;
  augmented_metrics_with_genai_synthetic: Record<string, number>;
}

export interface SyntheticClaim {
  [key: string]: string | number;
}

export interface AgentSummary {
  total_decisions: number;
  fraud_caught_rate: number;
  auto_approved_count: number;
  final_threshold_escalate: number;
  final_threshold_reject: number;
}

export interface AgentAdaptationRound {
  round: number;
  batch_size: number;
  n_auto_approve: number;
  n_escalate: number;
  n_reject: number;
  missed_fraud_in_approved: number;
  false_escalations: number;
  threshold_escalate_before: number;
  threshold_escalate_after: number;
  threshold_reject: number;
  adaptation_reason: string;
}

export interface AgentDecision {
  claim_id: string;
  timestamp: string;
  combined_score: number;
  ml_score: number;
  nlp_score: number;
  is_ring_member: boolean;
  confidence: 'high' | 'low';
  action: string;
  explanation: string[] | null;
  ground_truth_is_fraud: number;
  plan_steps_executed: string[];
}

export interface NewClaimPayload {
  policyholder_id: string;
  claim_type: string;
  claim_amount: number;
  claim_description: string;
  claim_date: string;
  claimant_age: number;
  annual_income: number;
  policy_tenure_months: number;
  prior_claims_count: number;
  city?: string;
  gender?: string;
  occupation?: string;
  agent_id?: string;
  bank_account?: string;
}
