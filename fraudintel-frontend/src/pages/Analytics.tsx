import { useEffect, useState } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, AreaChart, Area, XAxis, YAxis, CartesianGrid } from 'recharts';
import * as api from '../api/endpoints';
import type { DashboardSummary, ClaimsOverTime, ModelPerformance } from '../api/types';
import { friendlyError } from '../api/client';
import { ErrorBanner, NotAvailable, Skeleton } from '../components/States';

const RISK_COLORS: Record<string, string> = { LOW: '#22c55e', MEDIUM: '#eab308', HIGH: '#f97316', CRITICAL: '#ef4444' };

export default function Analytics() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [overTime, setOverTime] = useState<ClaimsOverTime | null>(null);
  const [models, setModels] = useState<ModelPerformance | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([api.getDashboardSummary(), api.getClaimsOverTime(), api.getModelPerformance()])
      .then(([s, ot, m]) => { setSummary(s); setOverTime(ot); setModels(m); })
      .catch((e) => setError(friendlyError(e, 'Unable to load analytics.')));
  }, []);

  if (error) return <ErrorBanner message={error} />;
  if (!summary || !overTime || !models) {
    return <div className="space-y-4"><Skeleton className="h-8 w-64" />{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-64 w-full" />)}</div>;
  }

  const fraudRate = summary.analyzed_claims > 0 ? (summary.high_risk_or_critical_count / summary.analyzed_claims) : 0;
  const riskPie = (['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as const).map((k) => ({ name: k, value: summary.risk_distribution[k] || 0 }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">Analytics center</h1>
        <p className="mt-1 text-sm text-slate-400">Fraud trends and model detection performance across the portfolio.</p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Metric label="Fraud rate (of analyzed)" value={`${(fraudRate * 100).toFixed(1)}%`} />
        <Metric label="Claims analyzed" value={summary.analyzed_claims.toLocaleString()} />
        <Metric label="Total claim volume" value={summary.total_claims.toLocaleString()} />
        <Metric label="Best model ROC-AUC" value={models.models.random_forest_ml.metrics.roc_auc?.toFixed(3) ?? '—'} />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-white/5 bg-navy-900/40 p-5">
          <h3 className="mb-4 font-display text-sm font-semibold text-white">Claim volume trend</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={overTime.items}>
                <defs>
                  <linearGradient id="volumeGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3b6bf6" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="#3b6bf6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
                <XAxis dataKey="month" tick={{ fill: '#94a3b8', fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: '#121c3a', border: '1px solid #ffffff1a', borderRadius: 10, fontSize: 12 }} />
                <Area type="monotone" dataKey="total" stroke="#3b6bf6" fill="url(#volumeGrad)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-white/5 bg-navy-900/40 p-5">
          <h3 className="mb-4 font-display text-sm font-semibold text-white">Risk distribution</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={riskPie} dataKey="value" nameKey="name" innerRadius={60} outerRadius={90} paddingAngle={3}>
                  {riskPie.map((r) => <Cell key={r.name} fill={RISK_COLORS[r.name]} stroke="none" />)}
                </Pie>
                <Tooltip contentStyle={{ background: '#121c3a', border: '1px solid #ffffff1a', borderRadius: 10, fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-white/5 bg-navy-900/40 p-5">
        <h3 className="mb-4 font-display text-sm font-semibold text-white">Model detection metrics</h3>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {Object.entries(models.models.random_forest_ml.metrics).map(([k, v]) => (
            <div key={k} className="rounded-xl bg-white/[0.03] p-3">
              <p className="text-[10px] uppercase tracking-wide text-slate-500">{k.replaceAll('_', ' ')}</p>
              <p className="mt-1 font-display text-lg font-bold text-white">{v.toFixed(v <= 1 ? 3 : 0)}</p>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-slate-500">From Random Forest — the current best-performing model. See Model Performance for the full breakdown across ML, DL, NLP, RNN, and GNN.</p>
      </div>

      <NotAvailable
        feature="Investigator performance metrics (average investigation time, false positive/negative rate)"
        reason="The backend doesn't currently track investigation start/close timestamps or labeled outcome reconciliation needed to compute these."
      />
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-2xl border border-white/5 bg-navy-900/40 p-5">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{label}</p>
      <p className="mt-2 font-display text-2xl font-bold text-white">{value}</p>
    </div>
  );
}
