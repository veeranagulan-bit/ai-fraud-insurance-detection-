import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Sparkles, CheckCircle2, XCircle, ArrowUpCircle, UserPlus, MessageSquarePlus,
  Loader2, ArrowLeft, Activity, Network as NetworkIcon, ClipboardList, User2,
} from 'lucide-react';
import * as api from '../api/endpoints';
import type { Claim, ClaimEvent, ClaimNetwork } from '../api/types';
import { friendlyError } from '../api/client';
import { RiskBadge, RiskGauge, StatusBadge } from '../components/RiskUI';
import { EmptyState, ErrorBanner, NotAvailable, Skeleton } from '../components/States';
import { formatCurrency, formatDate, formatDateOnly } from '../lib/format';
import { useAuth } from '../context/AuthContext';

type Tab = 'overview' | 'ai' | 'sequence' | 'network' | 'investigation' | 'audit';

export default function ClaimDetail() {
  const { claimId } = useParams<{ claimId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [claim, setClaim] = useState<Claim | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('overview');
  const [analyzing, setAnalyzing] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const load = useCallback(() => {
    if (!claimId) return;
    setLoading(true);
    setError(null);
    api.getClaim(claimId).then(setClaim).catch((e) => setError(friendlyError(e, 'Unable to load this claim.'))).finally(() => setLoading(false));
  }, [claimId]);

  useEffect(() => { load(); }, [load]);

  const runAnalysis = async () => {
    if (!claimId) return;
    setAnalyzing(true);
    try {
      await api.analyzeClaim(claimId);
      load();
    } catch (e) {
      setError(friendlyError(e, 'AI analysis failed. Please try again.'));
    } finally {
      setAnalyzing(false);
    }
  };

  const doAction = async (action: api.ClaimAction, label: string) => {
    if (!claimId || !user) return;
    if (!confirm(`${label} claim ${claimId}? This will be recorded in the audit log.`)) return;
    setActionLoading(action);
    try {
      await api.changeClaimStatus(claimId, action, user.display_name);
      load();
    } catch (e) {
      setError(friendlyError(e, 'Could not update this claim.'));
    } finally {
      setActionLoading(null);
    }
  };

  const assign = async () => {
    if (!claimId || !user) return;
    const name = prompt('Assign this claim to (investigator name):', user.display_name);
    if (!name) return;
    setActionLoading('ASSIGN');
    try {
      await api.assignInvestigator(claimId, name, user.display_name);
      load();
    } catch (e) {
      setError(friendlyError(e, 'Could not assign investigator.'));
    } finally {
      setActionLoading(null);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (error && !claim) {
    return <ErrorBanner message={error} onRetry={load} />;
  }
  if (!claim) return null;

  const a = claim.last_analysis;

  return (
    <div className="space-y-6">
      <button onClick={() => navigate(-1)} className="flex items-center gap-1.5 text-sm text-slate-400 hover:text-white">
        <ArrowLeft size={15} /> Back
      </button>

      {error && <ErrorBanner message={error} onRetry={load} />}

      {/* Header */}
      <div className="rounded-2xl border border-white/5 bg-navy-900/40 p-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-5">
            {a ? (
              <RiskGauge probability={a.fraud_probability} level={a.risk_level} size={110} />
            ) : (
              <div className="flex h-[110px] w-[110px] shrink-0 items-center justify-center rounded-full border border-dashed border-white/10 text-center text-[11px] text-slate-500">
                Not yet analyzed
              </div>
            )}
            <div>
              <p className="font-mono text-xs text-slate-500">CLAIM</p>
              <h1 className="font-display text-2xl font-bold text-white">{claim.claim_id}</h1>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <StatusBadge status={claim.status} />
                {a && <RiskBadge level={a.risk_level} />}
                {a?.is_ring_member && (
                  <span className="rounded-full bg-red-500/10 px-2.5 py-1 text-[11px] font-medium text-red-400">Fraud ring member</span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <ActionButton icon={<Sparkles size={14} />} label={analyzing ? 'Analyzing…' : 'Run AI analysis'} onClick={runAnalysis} loading={analyzing} primary />
            <ActionButton icon={<CheckCircle2 size={14} />} label="Approve" onClick={() => doAction('APPROVE', 'Approve')} loading={actionLoading === 'APPROVE'} tone="emerald" />
            <ActionButton icon={<ArrowUpCircle size={14} />} label="Escalate" onClick={() => doAction('ESCALATE', 'Escalate')} loading={actionLoading === 'ESCALATE'} tone="orange" />
            <ActionButton icon={<XCircle size={14} />} label="Reject" onClick={() => doAction('REJECT', 'Reject')} loading={actionLoading === 'REJECT'} tone="red" />
            <ActionButton icon={<Activity size={14} />} label="Start investigation" onClick={() => doAction('START_INVESTIGATION', 'Start investigation on')} loading={actionLoading === 'START_INVESTIGATION'} tone="violet" />
            <ActionButton icon={<MessageSquarePlus size={14} />} label="Request info" onClick={() => doAction('REQUEST_INFO', 'Request more information for')} loading={actionLoading === 'REQUEST_INFO'} />
            <ActionButton icon={<UserPlus size={14} />} label="Assign" onClick={assign} loading={actionLoading === 'ASSIGN'} />
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 overflow-x-auto rounded-xl border border-white/5 bg-navy-900/40 p-1">
        {([
          ['overview', 'Overview'],
          ['ai', 'AI analysis'],
          ['sequence', 'Sequence'],
          ['network', 'Network'],
          ['investigation', 'Investigation'],
          ['audit', 'Activity'],
        ] as [Tab, string][]).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              tab === key ? 'bg-brand-500/15 text-brand-400' : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'overview' && <OverviewTab claim={claim} />}
      {tab === 'ai' && <AiTab claim={claim} />}
      {tab === 'sequence' && <SequenceTab claimId={claim.claim_id} />}
      {tab === 'network' && <NetworkTab claimId={claim.claim_id} />}
      {tab === 'investigation' && <InvestigationTab claim={claim} onNoteAdded={load} />}
      {tab === 'audit' && <AuditTab claim={claim} />}
    </div>
  );
}

function ActionButton({ icon, label, onClick, loading, tone, primary }: {
  icon: React.ReactNode; label: string; onClick: () => void; loading?: boolean;
  tone?: 'emerald' | 'orange' | 'red' | 'violet'; primary?: boolean;
}) {
  const toneClass = primary
    ? 'bg-gradient-to-r from-brand-500 to-ai-500 text-white shadow-lg shadow-brand-500/20'
    : tone === 'emerald' ? 'bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20'
    : tone === 'orange' ? 'bg-orange-500/10 text-orange-400 hover:bg-orange-500/20'
    : tone === 'red' ? 'bg-red-500/10 text-red-400 hover:bg-red-500/20'
    : tone === 'violet' ? 'bg-violet-500/10 text-violet-400 hover:bg-violet-500/20'
    : 'bg-white/5 text-slate-300 hover:bg-white/10';
  return (
    <button
      onClick={onClick}
      disabled={loading}
      className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors disabled:opacity-60 ${toneClass}`}
    >
      {loading ? <Loader2 size={13} className="animate-spin" /> : icon}
      {label}
    </button>
  );
}

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <p className="text-[11px] uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-0.5 text-sm text-slate-200">{value}</p>
    </div>
  );
}

function OverviewTab({ claim }: { claim: Claim }) {
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <div className="rounded-2xl border border-white/5 bg-navy-900/40 p-5">
        <h3 className="mb-4 font-display text-sm font-semibold text-white">Policyholder</h3>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Policyholder ID" value={<span className="font-mono">{claim.policyholder_id}</span>} />
          <Field label="Age" value={claim.claimant_age} />
          <Field label="Gender" value={claim.gender} />
          <Field label="Occupation" value={claim.occupation} />
          <Field label="City" value={claim.city} />
          <Field label="Annual income" value={formatCurrency(claim.annual_income)} />
          <Field label="Prior claims" value={claim.prior_claims_count} />
          <Field label="Policy tenure" value={`${claim.policy_tenure_months} months (${claim.tenure_bucket})`} />
        </div>
      </div>
      <div className="rounded-2xl border border-white/5 bg-navy-900/40 p-5">
        <h3 className="mb-4 font-display text-sm font-semibold text-white">Claim</h3>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Claim type" value={claim.claim_type} />
          <Field label="Claim amount" value={formatCurrency(claim.claim_amount)} />
          <Field label="Claim date" value={formatDateOnly(claim.claim_date)} />
          <Field label="Claim / income ratio" value={claim.claim_to_income_ratio?.toFixed(2)} />
          <Field label="Agent ID" value={claim.agent_id ? <span className="font-mono">{claim.agent_id}</span> : '—'} />
          <Field label="Bank account" value={claim.bank_account ? <span className="font-mono">{claim.bank_account}</span> : '—'} />
          <Field label="Source" value={claim.source === 'historical' ? 'Historical dataset' : 'Submitted via app'} />
          <Field label="High-value claim" value={claim.is_high_value_claim ? 'Yes' : 'No'} />
        </div>
      </div>
      <div className="rounded-2xl border border-white/5 bg-navy-900/40 p-5 lg:col-span-2">
        <h3 className="mb-3 font-display text-sm font-semibold text-white">Claim description</h3>
        <p className="text-sm leading-relaxed text-slate-300">{claim.claim_description}</p>
      </div>
    </div>
  );
}

function AiTab({ claim }: { claim: Claim }) {
  const a = claim.last_analysis;
  if (!a) {
    return <NotAvailable feature="AI analysis" reason="This claim hasn't been analyzed yet. Click “Run AI analysis” above to score it with the live ML, NLP, and network models." />;
  }
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        <div className="rounded-2xl border border-white/5 bg-navy-900/40 p-5">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Machine learning</p>
          <p className="mt-2 font-display text-2xl font-bold text-brand-400">{(a.component_scores.ml * 100).toFixed(1)}%</p>
          <p className="mt-1 text-xs text-slate-500">Random Forest — tabular claim features</p>
        </div>
        <div className="rounded-2xl border border-white/5 bg-navy-900/40 p-5">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">NLP</p>
          <p className="mt-2 font-display text-2xl font-bold text-ai-400">{(a.component_scores.nlp * 100).toFixed(1)}%</p>
          <p className="mt-1 text-xs text-slate-500">TF-IDF + Logistic Regression on claim text</p>
        </div>
        <div className="rounded-2xl border border-white/5 bg-navy-900/40 p-5">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Deep learning (MLP)</p>
          {a.component_scores.dl_mlp_available ? (
            <>
              <p className="mt-2 font-display text-2xl font-bold text-cyan-400">{(a.component_scores.dl_mlp! * 100).toFixed(1)}%</p>
              <p className="mt-1 text-xs text-slate-500">Tabular + graph + GNN embedding features</p>
            </>
          ) : (
            <>
              <p className="mt-2 font-display text-lg font-semibold text-slate-500">Not available</p>
              <p className="mt-1 text-xs text-slate-500">No network history yet for this policyholder</p>
            </>
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-white/5 bg-navy-900/40 p-5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-display text-sm font-semibold text-white">Combined decision</h3>
          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
            a.recommended_action === 'AUTO_APPROVE' ? 'bg-emerald-500/10 text-emerald-400'
            : a.recommended_action === 'ESCALATE_TO_INVESTIGATOR' ? 'bg-orange-500/10 text-orange-400'
            : 'bg-red-500/10 text-red-400'
          }`}>
            {a.recommended_action.replaceAll('_', ' ')}
          </span>
        </div>
        <p className="text-sm text-slate-400">
          Confidence: <span className={a.confidence === 'high' ? 'text-emerald-400' : 'text-yellow-400'}>{a.confidence}</span>
          {' · '}Combined fraud probability weights ML (50%), NLP (35%), and a fraud-ring bonus.
        </p>
        {a.recommended_action === 'REJECT_PENDING_HUMAN_SIGNOFF' && (
          <p className="mt-3 rounded-lg bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-300">
            HUMAN APPROVAL REQUIRED before this claim can be rejected.
          </p>
        )}
      </div>

      <div className="rounded-2xl border border-white/5 bg-navy-900/40 p-5">
        <h3 className="mb-3 font-display text-sm font-semibold text-white">Why was this claim flagged?</h3>
        {a.explanation_factors.length === 0 ? (
          <p className="text-sm text-slate-500">No specific risk factors — this claim scored low enough for auto-approval.</p>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {a.explanation_factors.map((f, i) => (
              <div key={i} className="rounded-xl border border-orange-500/15 bg-orange-500/5 p-3.5">
                <p className="text-sm text-slate-200">{f}</p>
              </div>
            ))}
          </div>
        )}
        {a.suspicious_keywords.length > 0 && (
          <div className="mt-4">
            <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-500">Suspicious keywords in description</p>
            <div className="flex flex-wrap gap-2">
              {a.suspicious_keywords.map((k) => (
                <span key={k} className="rounded-md bg-red-500/10 px-2 py-1 text-xs font-mono text-red-300">{k}</span>
              ))}
            </div>
          </div>
        )}
      </div>

      {a.network_data_available && a.graph_features && (
        <div className="rounded-2xl border border-white/5 bg-navy-900/40 p-5">
          <h3 className="mb-3 font-display text-sm font-semibold text-white">Network / graph features</h3>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {Object.entries(a.graph_features).map(([k, v]) => (
              <Field key={k} label={k.replaceAll('_', ' ')} value={typeof v === 'number' ? v.toFixed(3) : String(v)} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function SequenceTab({ claimId }: { claimId: string }) {
  const [events, setEvents] = useState<ClaimEvent[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    api.getClaimEvents(claimId).then((r) => setEvents(r.events)).catch((e) => setError(friendlyError(e)));
  }, [claimId]);

  if (error) return <ErrorBanner message={error} />;
  if (events === null) return <Skeleton className="h-64 w-full" />;
  if (events.length === 0) return <EmptyState title="No event history" description="This claim has no recorded lifecycle events." />;

  return (
    <div className="rounded-2xl border border-white/5 bg-navy-900/40 p-6">
      <h3 className="mb-1 font-display text-sm font-semibold text-white">Claim event timeline</h3>
      <p className="mb-5 text-xs text-slate-500">
        Real per-claim lifecycle events with rule-based risk flagging (not a live RNN inference — see Model Performance for aggregate RNN metrics).
      </p>
      <div className="space-y-0">
        {events.map((ev, i) => (
          <div key={ev.step} className="flex gap-4">
            <div className="flex flex-col items-center">
              <span className={`flex h-3 w-3 shrink-0 rounded-full ${ev.flagged ? 'bg-red-500' : 'bg-brand-500'}`} />
              {i < events.length - 1 && <span className="w-px flex-1 bg-white/10" />}
            </div>
            <div className={`pb-6 ${i === events.length - 1 ? 'pb-0' : ''}`}>
              <p className={`text-sm font-medium ${ev.flagged ? 'text-red-400' : 'text-slate-200'}`}>
                {ev.event_type.replaceAll('_', ' ')} {ev.flagged && <span className="ml-1 text-[10px] uppercase text-red-400">flagged</span>}
              </p>
              <p className="text-xs text-slate-500">{formatDate(ev.event_time)} · Amount at step: {formatCurrency(ev.amount_at_step)}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function NetworkTab({ claimId }: { claimId: string }) {
  const [net, setNet] = useState<ClaimNetwork | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    api.getClaimNetwork(claimId).then(setNet).catch((e) => setError(friendlyError(e)));
  }, [claimId]);

  if (error) return <ErrorBanner message={error} />;
  if (net === null) return <Skeleton className="h-64 w-full" />;

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-white/5 bg-navy-900/40 p-6">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-ai-500/20 to-brand-500/20 text-ai-400">
            <NetworkIcon size={20} />
          </div>
          <div>
            <h3 className="font-display text-sm font-semibold text-white">Policyholder {net.policyholder_id}</h3>
            {net.is_ring_member && <p className="text-xs font-medium text-red-400">Flagged as a fraud ring member</p>}
          </div>
        </div>

        {net.neighbors.length === 0 ? (
          <EmptyState title="No suspicious relationships detected" description="This policyholder has no shared agents, addresses, or bank accounts with others in the network." />
        ) : (
          <div className="space-y-2">
            <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-500">
              {net.neighbors.length} connected {net.neighbors.length === 1 ? 'entity' : 'entities'}
            </p>
            {net.neighbors.map((n) => (
              <div key={n.neighbor_policyholder_id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/5 bg-white/[0.02] px-4 py-3">
                <span className="font-mono text-sm text-brand-400">{n.neighbor_policyholder_id}</span>
                <div className="flex flex-wrap gap-1.5">
                  {n.relationship_types.map((r) => (
                    <span key={r} className="rounded-md bg-violet-500/10 px-2 py-0.5 text-[11px] text-violet-300">{r.replaceAll('_', ' ')}</span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function InvestigationTab({ claim, onNoteAdded }: { claim: Claim; onNoteAdded: () => void }) {
  const { user } = useAuth();
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submitNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!note.trim() || !user) return;
    setSaving(true);
    try {
      await api.addNote(claim.claim_id, user.display_name, note.trim());
      setNote('');
      onNoteAdded();
    } catch (err) {
      setError(friendlyError(err, 'Could not save note.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
      <div className="rounded-2xl border border-white/5 bg-navy-900/40 p-5 lg:col-span-2">
        <h3 className="mb-4 font-display text-sm font-semibold text-white">Investigator notes</h3>
        {error && <ErrorBanner message={error} />}
        <form onSubmit={submitNote} className="mb-5 flex gap-2">
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Add an investigation note…"
            className="flex-1 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-brand-500/50 focus:outline-none"
          />
          <button
            disabled={saving || !note.trim()}
            className="flex items-center gap-1.5 rounded-xl bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
          >
            {saving ? <Loader2 size={14} className="animate-spin" /> : <MessageSquarePlus size={14} />}
            Add
          </button>
        </form>
        {claim.notes && claim.notes.length > 0 ? (
          <div className="space-y-3">
            {claim.notes.slice().reverse().map((n) => (
              <div key={n.id} className="rounded-xl border border-white/5 bg-white/[0.02] p-3.5">
                <div className="mb-1 flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-200">{n.author}</span>
                  <span className="text-xs text-slate-500">{formatDate(n.created_at)}</span>
                </div>
                <p className="text-sm text-slate-400">{n.note}</p>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState icon={<ClipboardList size={20} />} title="No notes yet" description="Add the first investigator note above." />
        )}
      </div>

      <div className="rounded-2xl border border-white/5 bg-navy-900/40 p-5">
        <h3 className="mb-4 font-display text-sm font-semibold text-white">Assignment</h3>
        <div className="flex items-center gap-3 rounded-xl bg-white/[0.02] p-3.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-violet-500/10 text-violet-400">
            <User2 size={16} />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-200">{claim.assigned_investigator || 'Unassigned'}</p>
            <p className="text-xs text-slate-500">Investigation status: {claim.investigation_status}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function AuditTab({ claim }: { claim: Claim }) {
  if (!claim.audit_history || claim.audit_history.length === 0) {
    return <EmptyState title="No activity recorded" description="Actions taken on this claim will appear here." />;
  }
  return (
    <div className="rounded-2xl border border-white/5 bg-navy-900/40 p-6">
      <h3 className="mb-4 font-display text-sm font-semibold text-white">Activity history</h3>
      <div className="space-y-4">
        {claim.audit_history.map((entry) => (
          <div key={entry.id} className="flex gap-3 border-b border-white/5 pb-4 last:border-0 last:pb-0">
            <div className="mt-1 h-2 w-2 shrink-0 rounded-full bg-brand-500" />
            <div className="flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-medium text-slate-200">{entry.action.replaceAll('_', ' ')}</p>
                <span className="text-xs text-slate-500">{formatDate(entry.created_at)}</span>
              </div>
              <p className="text-xs text-slate-500">By {entry.user_name}</p>
              <p className="mt-1 text-sm text-slate-400">{entry.description}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
