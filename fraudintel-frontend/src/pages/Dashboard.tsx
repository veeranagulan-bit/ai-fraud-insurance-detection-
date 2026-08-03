import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, LineChart, Line, Legend,
} from 'recharts';
import { FileText, ShieldAlert, Search as SearchIcon, TrendingUp, Sparkles, Loader2 } from 'lucide-react';
import * as api from '../api/endpoints';
import type { DashboardSummary, ClaimsByType, ClaimsOverTime, Claim } from '../api/types';
import { friendlyError } from '../api/client';
import { KpiCard } from '../components/KpiCard';
import { CardSkeleton, ErrorBanner } from '../components/States';
import { RiskBadge, StatusBadge } from '../components/RiskUI';
import { formatCurrency, formatDateOnly } from '../lib/format';
import { useAuth } from '../context/AuthContext';

const RISK_COLORS: Record<string, string> = { LOW: '#22c55e', MEDIUM: '#eab308', HIGH: '#f97316', CRITICAL: '#ef4444' };

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [byType, setByType] = useState<ClaimsByType | null>(null);
  const [overTime, setOverTime] = useState<ClaimsOverTime | null>(null);
  const [recent, setRecent] = useState<Claim[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    Promise.all([
      api.getDashboardSummary(),
      api.getClaimsByType(),
      api.getClaimsOverTime(),
      api.listClaims({ page: 1, page_size: 8 }),
    ])
      .then(([s, t, ot, claims]) => {
        setSummary(s);
        setByType(t);
        setOverTime(ot);
        setRecent(claims.items);
      })
      .catch((e) => setError(friendlyError(e, 'Unable to load dashboard data.')))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const runAnalyzeAll = async () => {
    setAnalyzing(true);
    try {
      await api.analyzeAll(200);
      load();
    } catch (e) {
      setError(friendlyError(e, 'Could not run AI analysis right now.'));
    } finally {
      setAnalyzing(false);
    }
  };

  const today = new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

  if (error && !summary) {
    return <ErrorBanner message={error} onRetry={load} />;
  }

  const riskPie = summary
    ? (['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as const).map((k) => ({ name: k, value: summary.risk_distribution[k] || 0 }))
    : [];
  const hasRiskData = riskPie.some((r) => r.value > 0);

  const statusBar = summary
    ? Object.entries(summary.claims_by_status).map(([status, count]) => ({ status: status.replace('_', ' '), count }))
    : [];

  return (
    <div className="space-y-7">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">
            Good day, {user?.display_name?.split(' ')[0]}
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Monitor claims, fraud risk, AI intelligence, and active investigations. <span className="text-slate-600">{today}</span>
          </p>
        </div>
        <button
          onClick={runAnalyzeAll}
          disabled={analyzing}
          className="flex items-center gap-2 self-start rounded-xl bg-gradient-to-r from-ai-500 to-brand-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-ai-500/20 transition-transform hover:scale-[1.02] disabled:opacity-60"
        >
          {analyzing ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />}
          Run AI analysis on more claims
        </button>
      </div>

      {error && <ErrorBanner message={error} onRetry={load} />}

      {summary?.note && (
        <p className="rounded-xl border border-cyan-400/15 bg-cyan-400/5 px-4 py-2.5 text-xs text-cyan-200/80">
          {summary.note}
        </p>
      )}

      {/* KPI Row */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {loading || !summary ? (
          Array.from({ length: 4 }).map((_, i) => <CardSkeleton key={i} />)
        ) : (
          <>
            <KpiCard
              label="Total claims"
              value={summary.total_claims}
              icon={<FileText size={17} />}
              accent="brand"
              sublabel={`${summary.analyzed_claims.toLocaleString()} analyzed by AI`}
              onClick={() => navigate('/claims')}
            />
            <KpiCard
              label="High / critical risk"
              value={summary.high_risk_or_critical_count}
              icon={<ShieldAlert size={17} />}
              accent="risk-critical"
              sublabel="Flagged by the scoring engine"
              onClick={() => navigate('/claims?risk_level=HIGH')}
            />
            <KpiCard
              label="Escalated / investigating"
              value={(summary.claims_by_status['ESCALATED'] || 0) + (summary.claims_by_status['UNDER_INVESTIGATION'] || 0)}
              icon={<SearchIcon size={17} />}
              accent="ai"
              sublabel="In the investigation queue"
              onClick={() => navigate('/investigations')}
            />
            <KpiCard
              label="Average fraud risk"
              value={summary.average_fraud_risk ? Math.round(summary.average_fraud_risk * 100) : 0}
              suffix="%"
              icon={<TrendingUp size={17} />}
              accent="cyan"
              sublabel="Across analyzed claims"
            />
          </>
        )}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="rounded-2xl border border-white/5 bg-navy-900/40 p-5 lg:col-span-2">
          <h3 className="font-display text-sm font-semibold text-white">Claims by status</h3>
          <p className="mb-4 text-xs text-slate-500">Current workflow distribution across every claim</p>
          <div className="h-64">
            {loading ? (
              <div className="h-full animate-pulse rounded-xl bg-white/5" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={statusBar}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
                  <XAxis dataKey="status" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ background: '#121c3a', border: '1px solid #ffffff1a', borderRadius: 10, fontSize: 12 }} />
                  <Bar dataKey="count" fill="#3b6bf6" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-white/5 bg-navy-900/40 p-5">
          <h3 className="font-display text-sm font-semibold text-white">Fraud risk distribution</h3>
          <p className="mb-2 text-xs text-slate-500">Of claims analyzed by AI</p>
          <div className="h-56">
            {loading ? (
              <div className="h-full animate-pulse rounded-xl bg-white/5" />
            ) : hasRiskData ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={riskPie}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={3}
                    onClick={(d: any) => navigate(`/claims?risk_level=${d.name}`)}
                    className="cursor-pointer"
                  >
                    {riskPie.map((r) => (
                      <Cell key={r.name} fill={RISK_COLORS[r.name]} stroke="none" />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ background: '#121c3a', border: '1px solid #ffffff1a', borderRadius: 10, fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full flex-col items-center justify-center text-center text-xs text-slate-500">
                No claims analyzed yet.
                <br />Run AI analysis to populate this chart.
              </div>
            )}
          </div>
          <div className="mt-1 flex flex-wrap gap-2">
            {riskPie.map((r) => (
              <span key={r.name} className="flex items-center gap-1.5 text-[11px] text-slate-400">
                <span className="h-2 w-2 rounded-full" style={{ background: RISK_COLORS[r.name] }} />
                {r.name} ({r.value})
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="rounded-2xl border border-white/5 bg-navy-900/40 p-5 lg:col-span-2">
          <h3 className="font-display text-sm font-semibold text-white">Claim volume over time</h3>
          <p className="mb-4 text-xs text-slate-500">Total claims vs. historically fraud-labeled claims, by month</p>
          <div className="h-64">
            {loading ? (
              <div className="h-full animate-pulse rounded-xl bg-white/5" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={overTime?.items ?? []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
                  <XAxis dataKey="month" tick={{ fill: '#94a3b8', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ background: '#121c3a', border: '1px solid #ffffff1a', borderRadius: 10, fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Line type="monotone" dataKey="total" name="Total claims" stroke="#3b6bf6" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="fraud_labeled" name="Historically fraud-labeled" stroke="#ef4444" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-white/5 bg-navy-900/40 p-5">
          <h3 className="font-display text-sm font-semibold text-white">Claims by type</h3>
          <p className="mb-4 text-xs text-slate-500">Volume across claim categories</p>
          <div className="h-64">
            {loading ? (
              <div className="h-full animate-pulse rounded-xl bg-white/5" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={byType?.items ?? []} layout="vertical" margin={{ left: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" horizontal={false} />
                  <XAxis type="number" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis dataKey="claim_type" type="category" width={90} tick={{ fill: '#94a3b8', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ background: '#121c3a', border: '1px solid #ffffff1a', borderRadius: 10, fontSize: 12 }} />
                  <Bar dataKey="count" fill="#8b5cf6" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Recent claims */}
      <div className="rounded-2xl border border-white/5 bg-navy-900/40 p-5">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-display text-sm font-semibold text-white">Recent claims</h3>
          <button onClick={() => navigate('/claims')} className="text-xs font-medium text-brand-400 hover:text-brand-300">
            View all →
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/5 text-xs uppercase tracking-wide text-slate-500">
                <th className="pb-2 pr-4 font-medium">Claim ID</th>
                <th className="pb-2 pr-4 font-medium">Type</th>
                <th className="pb-2 pr-4 font-medium">Amount</th>
                <th className="pb-2 pr-4 font-medium">Date</th>
                <th className="pb-2 pr-4 font-medium">Risk</th>
                <th className="pb-2 pr-4 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {loading
                ? Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i}><td colSpan={6} className="py-2"><div className="h-9 animate-pulse rounded-lg bg-white/5" /></td></tr>
                  ))
                : recent.map((c) => (
                    <tr
                      key={c.claim_id}
                      onClick={() => navigate(`/claims/${c.claim_id}`)}
                      className="cursor-pointer border-b border-white/5 last:border-0 hover:bg-white/[0.03] transition-colors"
                    >
                      <td className="py-3 pr-4 font-mono text-xs text-brand-400">{c.claim_id}</td>
                      <td className="py-3 pr-4 text-slate-300">{c.claim_type}</td>
                      <td className="py-3 pr-4 text-slate-300">{formatCurrency(c.claim_amount)}</td>
                      <td className="py-3 pr-4 text-slate-500">{formatDateOnly(c.claim_date)}</td>
                      <td className="py-3 pr-4">{c.last_analysis ? <RiskBadge level={c.last_analysis.risk_level} size="sm" /> : <span className="text-xs text-slate-600">Not analyzed</span>}</td>
                      <td className="py-3 pr-4"><StatusBadge status={c.status} /></td>
                    </tr>
                  ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
