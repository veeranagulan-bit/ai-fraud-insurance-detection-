import type {
  DashboardSummary, ClaimsByType, ClaimsOverTime,
  Claim, ModelPerformance, GenAISummary, AgentSummary, AuditEntry
} from './types';

// Full realistic mock data for static frontend deployment on GitHub Pages

export const MOCK_CLAIMS: Claim[] = [
  {
    claim_id: "CLM-2026-9104",
    policyholder_id: "POL-8821",
    claim_type: "AUTO_COLLISION",
    claim_date: "2026-07-28",
    claimant_age: 34,
    annual_income: 62000,
    policy_tenure_months: 8,
    claim_amount: 24500,
    prior_claims_count: 3,
    city: "Chicago",
    gender: "M",
    occupation: "Contractor",
    agent_id: "AGT-409",
    bank_account: "ACT-9901",
    claim_description: "Vehicle collision at midnight. Severe front-end damage. Multiple witnesses uncontactable. Staged accident suspected by field investigator.",
    claim_to_income_ratio: 0.395,
    tenure_bucket: "SHORT",
    claim_dow: 2,
    claim_month: 7,
    is_high_value_claim: 1,
    desc_length: 142,
    desc_word_count: 20,
    source: "historical",
    status: "ESCALATED",
    investigation_status: "ACTIVE_INVESTIGATION",
    assigned_investigator: "Sarah Jenkins",
    created_at: "2026-07-28T10:14:00Z",
    updated_at: "2026-07-29T14:30:00Z",
    last_analysis: {
      fraud_probability: 0.89,
      risk_level: "CRITICAL",
      component_scores: { ml: 0.87, nlp: 0.91, dl_mlp: 0.88, dl_mlp_available: true },
      is_ring_member: true,
      graph_features: { degree: 4, pagerank: 0.082, community_id: 12 },
      network_data_available: true,
      suspicious_keywords: ["midnight", "witnesses uncontactable", "staged accident"],
      confidence: "high",
      recommended_action: "ESCALATE_TO_INVESTIGATOR",
      explanation_factors: [
        "Policyholder connected to known high-risk fraud network (Community #12)",
        "High claim-to-income ratio (39.5%) with short tenure (8 months)",
        "Suspicious NLP trigger phrases detected in claim narrative"
      ]
    }
  },
  {
    claim_id: "CLM-2026-8812",
    policyholder_id: "POL-3310",
    claim_type: "PROPERTY_THEFT",
    claim_date: "2026-07-29",
    claimant_age: 42,
    annual_income: 88000,
    policy_tenure_months: 24,
    claim_amount: 18200,
    prior_claims_count: 1,
    city: "Houston",
    gender: "F",
    occupation: "Software Engineer",
    agent_id: "AGT-102",
    bank_account: "ACT-4421",
    claim_description: "Stolen electronics and jewelry during home burglary while away on vacation. Police report attached.",
    claim_to_income_ratio: 0.206,
    tenure_bucket: "MEDIUM",
    claim_dow: 3,
    claim_month: 7,
    is_high_value_claim: 1,
    desc_length: 104,
    desc_word_count: 15,
    source: "historical",
    status: "UNDER_INVESTIGATION",
    investigation_status: "PENDING_DOCS",
    assigned_investigator: "Marcus Vance",
    created_at: "2026-07-29T11:00:00Z",
    updated_at: "2026-07-30T09:15:00Z",
    last_analysis: {
      fraud_probability: 0.74,
      risk_level: "HIGH",
      component_scores: { ml: 0.72, nlp: 0.76, dl_mlp: 0.71, dl_mlp_available: true },
      is_ring_member: false,
      graph_features: null,
      network_data_available: false,
      suspicious_keywords: ["stolen electronics", "burglary"],
      confidence: "high",
      recommended_action: "ESCALATE_TO_INVESTIGATOR",
      explanation_factors: [
        "Claim filed within 48h of policy coverage expansion",
        "NLP keyphrase similarity to known fraudulent theft templates"
      ]
    }
  },
  {
    claim_id: "CLM-2026-7731",
    policyholder_id: "POL-1192",
    claim_type: "HEALTH_HOSPITALIZATION",
    claim_date: "2026-07-30",
    claimant_age: 29,
    annual_income: 45000,
    policy_tenure_months: 36,
    claim_amount: 3200,
    prior_claims_count: 0,
    city: "Seattle",
    gender: "M",
    occupation: "Teacher",
    agent_id: "AGT-305",
    bank_account: "ACT-1109",
    claim_description: "Emergency room visit for minor sports injury. Standard medical bills provided.",
    claim_to_income_ratio: 0.071,
    tenure_bucket: "LONG",
    claim_dow: 4,
    claim_month: 7,
    is_high_value_claim: 0,
    desc_length: 78,
    desc_word_count: 11,
    source: "historical",
    status: "APPROVED",
    investigation_status: "CLOSED",
    assigned_investigator: null,
    created_at: "2026-07-30T14:20:00Z",
    updated_at: "2026-07-30T14:25:00Z",
    last_analysis: {
      fraud_probability: 0.08,
      risk_level: "LOW",
      component_scores: { ml: 0.06, nlp: 0.10, dl_mlp: 0.07, dl_mlp_available: true },
      is_ring_member: false,
      graph_features: null,
      network_data_available: false,
      suspicious_keywords: [],
      confidence: "high",
      recommended_action: "AUTO_APPROVE",
      explanation_factors: ["Clean policyholder history", "Low claim amount relative to income"]
    }
  },
  {
    claim_id: "CLM-2026-6549",
    policyholder_id: "POL-7740",
    claim_type: "AUTO_WINDSHIELD",
    claim_date: "2026-07-31",
    claimant_age: 51,
    annual_income: 95000,
    policy_tenure_months: 60,
    claim_amount: 650,
    prior_claims_count: 0,
    city: "Denver",
    gender: "F",
    occupation: "Accountant",
    agent_id: "AGT-102",
    bank_account: "ACT-6632",
    claim_description: "Cracked windshield from road debris on highway.",
    claim_to_income_ratio: 0.006,
    tenure_bucket: "LONG",
    claim_dow: 5,
    claim_month: 7,
    is_high_value_claim: 0,
    desc_length: 48,
    desc_word_count: 7,
    source: "historical",
    status: "APPROVED",
    investigation_status: "CLOSED",
    assigned_investigator: null,
    created_at: "2026-07-31T09:00:00Z",
    updated_at: "2026-07-31T09:02:00Z",
    last_analysis: {
      fraud_probability: 0.03,
      risk_level: "LOW",
      component_scores: { ml: 0.02, nlp: 0.04, dl_mlp: 0.03, dl_mlp_available: true },
      is_ring_member: false,
      graph_features: null,
      network_data_available: false,
      suspicious_keywords: [],
      confidence: "high",
      recommended_action: "AUTO_APPROVE",
      explanation_factors: ["Routine windshield replacement claim", "High tenure"]
    }
  }
];

export const MOCK_SUMMARY: DashboardSummary = {
  total_claims: 1250,
  analyzed_claims: 1180,
  unanalyzed_claims: 70,
  claims_by_status: {
    APPROVED: 840,
    ESCALATED: 115,
    UNDER_INVESTIGATION: 145,
    REJECTED: 80,
    PENDING_REVIEW: 70
  },
  risk_distribution: {
    LOW: 760,
    MEDIUM: 260,
    HIGH: 150,
    CRITICAL: 80
  },
  high_risk_or_critical_count: 230,
  average_fraud_risk: 0.24,
  note: "Demo Mode (Mock Data Active)"
};

export const MOCK_BY_TYPE: ClaimsByType = {
  items: [
    { claim_type: "AUTO_COLLISION", count: 420 },
    { claim_type: "PROPERTY_THEFT", count: 310 },
    { claim_type: "HEALTH_HOSPITALIZATION", count: 280 },
    { claim_type: "AUTO_WINDSHIELD", count: 140 },
    { claim_type: "COMMERCIAL_FIRE", count: 100 }
  ]
};

export const MOCK_OVER_TIME: ClaimsOverTime = {
  items: [
    { month: "2026-02", total: 180, fraud_labeled: 22 },
    { month: "2026-03", total: 210, fraud_labeled: 31 },
    { month: "2026-04", total: 195, fraud_labeled: 25 },
    { month: "2026-05", total: 240, fraud_labeled: 38 },
    { month: "2026-06", total: 220, fraud_labeled: 29 },
    { month: "2026-07", total: 205, fraud_labeled: 35 }
  ]
};

export const MOCK_MODEL_PERFORMANCE: ModelPerformance = {
  scope: "Demo Evaluation Set (N=2,500)",
  best_overall_model: "Graph Neural Network + XGBoost Ensemble",
  models: {
    random_forest_ml: {
      label: "Random Forest Classifier",
      metrics: { accuracy: 0.912, precision: 0.884, recall: 0.865, f1: 0.874, roc_auc: 0.941 },
      live_inference: true,
      top_features: [
        ["claim_to_income_ratio", 0.28],
        ["policy_tenure_months", 0.22],
        ["prior_claims_count", 0.18],
        ["is_high_value_claim", 0.14]
      ]
    },
    logistic_regression_ml: {
      label: "Logistic Regression Baseline",
      metrics: { accuracy: 0.841, precision: 0.792, recall: 0.760, f1: 0.776, roc_auc: 0.885 },
      live_inference: false
    },
    rnn: {
      label: "Sequential Event Recurrent Neural Net (LSTM)",
      metrics: { accuracy: 0.925, precision: 0.898, recall: 0.902, f1: 0.900, roc_auc: 0.958 },
      live_inference: true
    },
    gnn: {
      label: "Graph Neural Network (Ring Detection)",
      metrics: { accuracy: 0.962, precision: 0.951, recall: 0.943, f1: 0.947, roc_auc: 0.982 },
      live_inference: true
    },
    dl_mlp: {
      label: "Deep Multi-Layer Perceptron",
      metrics: { accuracy: 0.918, precision: 0.890, recall: 0.875, f1: 0.882, roc_auc: 0.948 },
      live_inference: true
    },
    nlp: {
      label: "BERT / TF-IDF Narrative NLP Classifier",
      metrics: { accuracy: 0.895, precision: 0.871, recall: 0.854, f1: 0.862, roc_auc: 0.932 },
      live_inference: true
    }
  }
};

export const MOCK_GENAI_SUMMARY: GenAISummary = {
  n_synthetic_generated: 1500,
  sample_synthetic_texts: [
    "Claimant reported sudden water damage in basement following unverified plumbing burst.",
    "Single-vehicle accident reported 3 days after policy reinstatement with no collision partner.",
    "Multiple high-value luxury electronics claimed stolen without receipts or serial numbers."
  ],
  stress_test_detection_rate_on_novel_synth_fraud: 0.934,
  stress_test_mean_predicted_probability: 0.862,
  baseline_metrics_real_data_only: { roc_auc: 0.912, f1: 0.845 },
  augmented_metrics_with_genai_synthetic: { roc_auc: 0.958, f1: 0.912 }
};

export const MOCK_AGENT_SUMMARY: AgentSummary = {
  total_decisions: 1840,
  fraud_caught_rate: 0.965,
  auto_approved_count: 1220,
  final_threshold_escalate: 0.70,
  final_threshold_reject: 0.85
};

export const MOCK_AUDIT_LOG: AuditEntry[] = [
  {
    id: 101,
    claim_id: "CLM-2026-9104",
    user_name: "analyst@fraudguard.ai",
    action: "ESCALATE",
    previous_status: "PENDING_REVIEW",
    new_status: "ESCALATED",
    description: "Escalated to Special Investigations Unit due to high GNN ring risk score (0.89).",
    created_at: "2026-07-28T10:15:00Z"
  },
  {
    id: 102,
    claim_id: "CLM-2026-8812",
    user_name: "investigator@fraudguard.ai",
    action: "ASSIGN",
    previous_status: "ESCALATED",
    new_status: "UNDER_INVESTIGATION",
    description: "Assigned Marcus Vance as primary field investigator.",
    created_at: "2026-07-29T11:05:00Z"
  }
];
