import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldAlert, Search, ChevronLeft, ChevronRight } from 'lucide-react';
import * as api from '../api/endpoints';
import type { Claim, InvestigationCounts } from '../api/types';
import { friendlyError } from '../api/client';
import { RiskBadge, StatusBadge } from '../components/RiskUI';
import { EmptyState, ErrorBanner, TableSkeleton, CardSkeleton } from '../components/States';
import { formatCurrency, formatDate } from '../lib/format';

export default function InvestigationQueue() {
  const navigate = useNavigate();
  const [counts, setCounts] = useState<InvestigationCounts | null>(null);
  const [items, setItems] = useState<Claim[]>([]);
  const [total, setTotal] = useState(0);
  const [status, setStatus] = useState<string>('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const pageSize = 20;

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    Promise.all([
      api.getInvestigationCounts(),
      api.getInvestigationQueue(status || undefined, page, pageSize),
    ])
      .then(([c, q]) => {
        setCounts(c);
        setItems(q.items);
        setTotal(q.total);
      })
      .catch((e) => setError(friendlyError(e, 'Unable to load the investigation queue.')))
      .finally(() => setLoading(false));
  }, [status, page]);

  useEffect(() => { load(); }, [load]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">Investigation queue</h1>
        <p className="mt-1 text-sm text-slate-400">Claims escalated for human investigation or already under review.</p>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-2">
        {loading || !counts ? (
          <>
            <CardSkeleton /><CardSkeleton />
          </>
        ) : (
          <>
            <button
              onClick={() => { setStatus('ESCALATED'); setPage(1); }}
              className={`rounded-2xl border p-5 text-left transition-colors ${status === 'ESCALATED' ? 'border-orange-500/40 bg-orange-500/10' : 'border-white/5 bg-navy-900/40 hover:border-white/15'}`}
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Escalated</p>
                <ShieldAlert size={16} className="text-orange-400" />
              </div>
              <p className="mt-2 font-display text-3xl font-bold text-orange-400">{counts.ESCALATED || 0}</p>
            </button>
            <button
              onClick={() => { setStatus('UNDER_INVESTIGATION'); setPage(1); }}
              className={`rounded-2xl border p-5 text-left transition-colors ${status === 'UNDER_INVESTIGATION' ? 'border-violet-500/40 bg-violet-500/10' : 'border-white/5 bg-navy-900/40 hover:border-white/15'}`}
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Under investigation</p>
                <Search size={16} className="text-violet-400" />
              </div>
              <p className="mt-2 font-display text-3xl font-bold text-violet-400">{counts.UNDER_INVESTIGATION || 0}</p>
            </button>
          </>
        )}
      </div>

      {status && (
        <button onClick={() => { setStatus(''); setPage(1); }} className="text-xs text-brand-400 hover:text-brand-300">
          ← Clear filter, show all queue items
        </button>
      )}

      {error && <ErrorBanner message={error} onRetry={load} />}

      <div className="rounded-2xl border border-white/5 bg-navy-900/40 p-5">
        {loading ? (
          <TableSkeleton rows={8} />
        ) : items.length === 0 ? (
          <EmptyState title="No active investigations" description="Nothing is currently escalated or under investigation." />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-white/5 text-xs uppercase tracking-wide text-slate-500">
                    <th className="pb-2 pr-4 font-medium">Claim ID</th>
                    <th className="pb-2 pr-4 font-medium">Type</th>
                    <th className="pb-2 pr-4 font-medium">Amount</th>
                    <th className="pb-2 pr-4 font-medium">Risk</th>
                    <th className="pb-2 pr-4 font-medium">Status</th>
                    <th className="pb-2 pr-4 font-medium">Investigator</th>
                    <th className="pb-2 pr-4 font-medium">Updated</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((c) => (
                    <tr key={c.claim_id} onClick={() => navigate(`/claims/${c.claim_id}`)} className="cursor-pointer border-b border-white/5 last:border-0 hover:bg-white/[0.03] transition-colors">
                      <td className="py-3 pr-4 font-mono text-xs text-brand-400">{c.claim_id}</td>
                      <td className="py-3 pr-4 text-slate-300">{c.claim_type}</td>
                      <td className="py-3 pr-4 text-slate-300">{formatCurrency(c.claim_amount)}</td>
                      <td className="py-3 pr-4">{c.last_analysis ? <RiskBadge level={c.last_analysis.risk_level} size="sm" /> : <span className="text-xs text-slate-600">Not analyzed</span>}</td>
                      <td className="py-3 pr-4"><StatusBadge status={c.status} /></td>
                      <td className="py-3 pr-4 text-slate-400">{c.assigned_investigator || 'Unassigned'}</td>
                      <td className="py-3 pr-4 text-slate-500 text-xs">{formatDate(c.updated_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
              <span>Page {page} of {totalPages}</span>
              <div className="flex gap-2">
                <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="flex items-center gap-1 rounded-lg border border-white/10 px-3 py-1.5 disabled:opacity-40 hover:bg-white/5"><ChevronLeft size={14} /> Prev</button>
                <button disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} className="flex items-center gap-1 rounded-lg border border-white/10 px-3 py-1.5 disabled:opacity-40 hover:bg-white/5">Next <ChevronRight size={14} /></button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
