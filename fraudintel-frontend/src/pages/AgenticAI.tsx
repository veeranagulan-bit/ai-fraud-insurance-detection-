import { useEffect, useState } from 'react';
import { Eye, Brain, ListChecks, Zap, ChevronRight, Loader2 } from 'lucide-react';
import * as api from '../api/endpoints';
import type { AgentSummary, AgentAdaptationRound, AgentDecision } from '../api/types';
import { friendlyError } from '../api/client';
import { ErrorBanner, Skeleton, EmptyState } from '../components/States';
import { formatDate } from '../lib/format';

const ACTION_STYLE: Record<string, { bg: string; text: string; label: string }> = {
  AUTO_APPROVE: { bg: 'bg-emerald-500/10', text: 'text-emerald-400', label: 'Auto approve' },
  ESCALATE_TO_INVESTIGATOR: { bg: 'bg-orange-500/10', text: 'text-orange-400', label: 'Escalate to investigator' },
  REJECT_PENDING_HUMAN_SIGNOFF: { bg: 'bg-red-500/10', text: 'text-red-400', label: 'Human approval required' },
};

export default function AgenticAI() {
  const [summary, setSummary] = useState<AgentSummary | null>(null);
  const [adaptLog, setAdaptLog] = useState<AgentAdaptationRound[]>([]);
  const [decisions, setDecisions] = useState<AgentDecision[]>([]);
  const [filter, setFilter] = useState<string>('');
  const [selected, setSelected] = useState<AgentDecision | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadingDecisions, setLoadingDecisions] = useState(false);

  useEffect(() => {
    Promise.all([api.getAgentSummary(), api.getAgentAdaptationLog(), api.getAgentDecisions(undefined, 100)])
      .then(([s, log, dec]) => {
        setSummary(s);
        setAdaptLog(log.items);
        setDecisions(dec.items);
        setSelected(dec.items[0] ?? null);
      })
      .catch((e) => setError(friendlyError(e, 'Unable to load Agentic AI data.')));
  }, []);

  useEffect(() => {
    if (!summary) return;
    setLoadingDecisions(true);
    api.getAgentDecisions(filter || undefined, 100)
      .then((d) => { setDecisions(d.items); setSelected(d.items[0] ?? null); })
      .catch((e) => setError(friendlyError(e)))
      .finally(() => setLoadingDecisions(false));
  }, [filter]);

  if (error) return <ErrorBanner message={error} />;
  if (!summary) {
    return <div className="space-y-4"><Skeleton className="h-8 w-64" />{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-40 w-full" />)}</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">Agentic AI investigation</h1>
        <p className="mt-1 text-sm text-slate-400">Historical decision log from the perceive → reason → plan → act autonomous agent (1,500 claims processed).</p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Total decisions" value={summary.total_decisions.toLocaleString()} />
        <Stat label="Fraud caught rate" value={`${(summary.fraud_caught_rate * 100).toFixed(1)}%`} />
        <Stat label="Auto-approved" value={summary.auto_approved_count.toLocaleString()} />
        <Stat label="Escalate threshold" value={summary.final_threshold_escalate.toFixed(2)} />
      </div>

      <div className="rounded-2xl border border-white/5 bg-navy-900/40 p-5">
        <h3 className="mb-1 font-display text-sm font-semibold text-white">Adaptive threshold log</h3>
        <p className="mb-4 text-xs text-slate-500">The agent adjusts its escalation threshold across batches based on missed fraud and false escalations.</p>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/5 text-xs uppercase tracking-wide text-slate-500">
                <th className="pb-2 pr-4 font-medium">Round</th>
                <th className="pb-2 pr-4 font-medium">Batch size</th>
                <th className="pb-2 pr-4 font-medium">Approve / Escalate / Reject</th>
                <th className="pb-2 pr-4 font-medium">Missed fraud</th>
                <th className="pb-2 pr-4 font-medium">Threshold change</th>
                <th className="pb-2 pr-4 font-medium">Reason</th>
              </tr>
            </thead>
            <tbody>
              {adaptLog.map((r) => (
                <tr key={r.round} className="border-b border-white/5 last:border-0">
                  <td className="py-2.5 pr-4 font-mono text-brand-400">{r.round}</td>
                  <td className="py-2.5 pr-4 text-slate-300">{r.batch_size}</td>
                  <td className="py-2.5 pr-4 text-slate-300 font-mono text-xs">{r.n_auto_approve} / {r.n_escalate} / {r.n_reject}</td>
                  <td className="py-2.5 pr-4 text-red-400">{r.missed_fraud_in_approved}</td>
                  <td className="py-2.5 pr-4 font-mono text-xs text-slate-300">{r.threshold_escalate_before.toFixed(2)} → {r.threshold_escalate_after.toFixed(2)}</td>
                  <td className="py-2.5 pr-4 text-xs text-slate-500">{r.adaptation_reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
        <div className="rounded-2xl border border-white/5 bg-navy-900/40 p-5 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-display text-sm font-semibold text-white">Decision log</h3>
            {loadingDecisions && <Loader2 size={14} className="animate-spin text-slate-500" />}
          </div>
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="mb-3 w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-300 focus:border-brand-500/50 focus:outline-none"
          >
            <option value="">All actions</option>
            <option value="AUTO_APPROVE">Auto approve</option>
            <option value="ESCALATE_TO_INVESTIGATOR">Escalate to investigator</option>
            <option value="REJECT_PENDING_HUMAN_SIGNOFF">Human approval required</option>
          </select>
          <div className="max-h-[520px] space-y-1.5 overflow-y-auto pr-1">
            {decisions.length === 0 && <EmptyState title="No decisions match this filter" />}
            {decisions.map((d) => (
              <button
                key={d.claim_id + d.timestamp}
                onClick={() => setSelected(d)}
                className={`flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left transition-colors ${
                  selected?.claim_id === d.claim_id ? 'border-brand-500/40 bg-brand-500/10' : 'border-white/5 hover:bg-white/5'
                }`}
              >
                <div>
                  <p className="font-mono text-xs text-slate-200">{d.claim_id}</p>
                  <p className={`text-[11px] font-medium ${ACTION_STYLE[d.action]?.text}`}>{ACTION_STYLE[d.action]?.label ?? d.action}</p>
                </div>
                <ChevronRight size={14} className="text-slate-600" />
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-3">
          {selected ? <AgentFlow decision={selected} /> : <EmptyState title="Select a decision to inspect" />}
        </div>
      </div>
    </div>
  );
}

function AgentFlow({ decision }: { decision: AgentDecision }) {
  const style = ACTION_STYLE[decision.action] ?? { bg: 'bg-slate-500/10', text: 'text-slate-300', label: decision.action };
  return (
    <div className="rounded-2xl border border-white/5 bg-navy-900/40 p-5">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <p className="font-mono text-xs text-slate-500">CLAIM</p>
          <h3 className="font-display text-lg font-bold text-white">{decision.claim_id}</h3>
        </div>
        <span className={`rounded-full px-3 py-1.5 text-xs font-semibold ${style.bg} ${style.text}`}>{style.label}</span>
      </div>

      <div className="space-y-4">
        <Stage icon={<Eye size={16} />} title="Perceive" color="text-brand-400" bg="bg-brand-500/10">
          <p className="text-sm text-slate-300">ML score: <span className="font-mono">{(decision.ml_score * 100).toFixed(1)}%</span> · NLP score: <span className="font-mono">{(decision.nlp_score * 100).toFixed(1)}%</span></p>
          {decision.is_ring_member && <p className="mt-1 text-xs font-medium text-red-400">Fraud ring membership detected</p>}
        </Stage>
        <Stage icon={<Brain size={16} />} title="Reason" color="text-ai-400" bg="bg-ai-500/10">
          <p className="text-sm text-slate-300">
            Combined score <span className="font-mono">{(decision.combined_score * 100).toFixed(1)}%</span> with{' '}
            <span className={decision.confidence === 'high' ? 'text-emerald-400' : 'text-yellow-400'}>{decision.confidence} confidence</span>
          </p>
          {decision.explanation && decision.explanation.length > 0 && (
            <ul className="mt-1.5 list-inside list-disc space-y-0.5 text-xs text-slate-400">
              {decision.explanation.map((e, i) => <li key={i}>{e}</li>)}
            </ul>
          )}
        </Stage>
        <Stage icon={<ListChecks size={16} />} title="Plan" color="text-cyan-400" bg="bg-cyan-400/10">
          <ul className="space-y-1 text-sm text-slate-300">
            {decision.plan_steps_executed.map((s, i) => (
              <li key={i} className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" /> {s}
              </li>
            ))}
          </ul>
        </Stage>
        <Stage icon={<Zap size={16} />} title="Act" color={style.text} bg={style.bg}>
          <p className={`text-sm font-semibold ${style.text}`}>{style.label}</p>
          {decision.action === 'REJECT_PENDING_HUMAN_SIGNOFF' && (
            <p className="mt-1.5 rounded-lg bg-red-500/10 px-2.5 py-1.5 text-xs font-semibold text-red-300">HUMAN APPROVAL REQUIRED</p>
          )}
        </Stage>
      </div>

      <p className="mt-4 text-xs text-slate-600">{formatDate(decision.timestamp)}</p>
    </div>
  );
}

function Stage({ icon, title, color, bg, children }: { icon: React.ReactNode; title: string; color: string; bg: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3">
      <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${bg} ${color}`}>{icon}</div>
      <div className="flex-1 rounded-xl border border-white/5 bg-white/[0.02] p-3.5">
        <p className={`mb-1 text-xs font-semibold uppercase tracking-wide ${color}`}>{title}</p>
        {children}
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-2xl border border-white/5 bg-navy-900/40 p-5">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{label}</p>
      <p className="mt-2 font-display text-2xl font-bold text-white">{value}</p>
    </div>
  );
}
