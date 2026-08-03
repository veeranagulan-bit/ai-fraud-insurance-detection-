import { useEffect, useState, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Search, ChevronLeft, ChevronRight, FileText, SlidersHorizontal } from 'lucide-react';
import * as api from '../api/endpoints';
import type { Claim } from '../api/types';
import { friendlyError } from '../api/client';
import { RiskBadge, StatusBadge } from '../components/RiskUI';
import { EmptyState, ErrorBanner, TableSkeleton } from '../components/States';
import { formatCurrency, formatDateOnly } from '../lib/format';

const STATUS_OPTIONS = ['PENDING_REVIEW', 'APPROVED', 'REJECTED', 'ESCALATED', 'UNDER_INVESTIGATION'];
const RISK_OPTIONS = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];

export default function ClaimsList() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [items, setItems] = useState<Claim[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const q = params.get('q') || '';
  const status = params.get('status') || '';
  const risk_level = params.get('risk_level') || '';
  const page = parseInt(params.get('page') || '1', 10);
  const pageSize = 20;

  const [searchInput, setSearchInput] = useState(q);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    api
      .listClaims({ q: q || undefined, status: status || undefined, risk_level: risk_level || undefined, page, page_size: pageSize })
      .then((res) => {
        setItems(res.items);
        setTotal(res.total);
      })
      .catch((e) => setError(friendlyError(e, 'Unable to load claims.')))
      .finally(() => setLoading(false));
  }, [q, status, risk_level, page]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { setSearchInput(q); }, [q]);

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    next.delete('page');
    setParams(next);
  };

  const goToPage = (p: number) => {
    const next = new URLSearchParams(params);
    next.set('page', String(p));
    setParams(next);
  };

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">Claims</h1>
          <p className="mt-1 text-sm text-slate-400">{total.toLocaleString()} claims match your filters</p>
        </div>
        <button
          onClick={() => navigate('/claims/new')}
          className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-brand-500 to-ai-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-brand-500/20 hover:scale-[1.02] transition-transform"
        >
          <FileText size={15} /> New claim
        </button>
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-white/5 bg-navy-900/40 p-4 sm:flex-row sm:items-center">
        <form
          onSubmit={(e) => { e.preventDefault(); updateParam('q', searchInput); }}
          className="relative flex-1"
        >
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by claim ID, policyholder, or agent…"
            className="w-full rounded-xl border border-white/10 bg-white/5 py-2 pl-9 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-brand-500/50 focus:outline-none"
          />
        </form>
        <div className="flex items-center gap-2 text-slate-500">
          <SlidersHorizontal size={14} />
        </div>
        <select
          value={status}
          onChange={(e) => updateParam('status', e.target.value)}
          className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-300 focus:border-brand-500/50 focus:outline-none"
        >
          <option value="">All statuses</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s.replace('_', ' ')}</option>
          ))}
        </select>
        <select
          value={risk_level}
          onChange={(e) => updateParam('risk_level', e.target.value)}
          className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-300 focus:border-brand-500/50 focus:outline-none"
        >
          <option value="">All risk levels</option>
          {RISK_OPTIONS.map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>
      </div>

      {error && <ErrorBanner message={error} onRetry={load} />}

      <div className="rounded-2xl border border-white/5 bg-navy-900/40 p-5">
        {loading ? (
          <TableSkeleton rows={8} />
        ) : items.length === 0 ? (
          <EmptyState title="No claims found" description="Try adjusting your search or filters." />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-white/5 text-xs uppercase tracking-wide text-slate-500">
                    <th className="pb-2 pr-4 font-medium">Claim ID</th>
                    <th className="pb-2 pr-4 font-medium">Policyholder</th>
                    <th className="pb-2 pr-4 font-medium">Type</th>
                    <th className="pb-2 pr-4 font-medium">Amount</th>
                    <th className="pb-2 pr-4 font-medium">Date</th>
                    <th className="pb-2 pr-4 font-medium">Fraud score</th>
                    <th className="pb-2 pr-4 font-medium">Risk</th>
                    <th className="pb-2 pr-4 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((c) => (
                    <tr
                      key={c.claim_id}
                      onClick={() => navigate(`/claims/${c.claim_id}`)}
                      className="cursor-pointer border-b border-white/5 last:border-0 hover:bg-white/[0.03] transition-colors"
                    >
                      <td className="py-3 pr-4 font-mono text-xs text-brand-400">{c.claim_id}</td>
                      <td className="py-3 pr-4 font-mono text-xs text-slate-400">{c.policyholder_id}</td>
                      <td className="py-3 pr-4 text-slate-300">{c.claim_type}</td>
                      <td className="py-3 pr-4 text-slate-300">{formatCurrency(c.claim_amount)}</td>
                      <td className="py-3 pr-4 text-slate-500">{formatDateOnly(c.claim_date)}</td>
                      <td className="py-3 pr-4 text-slate-300 font-mono">
                        {c.last_analysis ? `${(c.last_analysis.fraud_probability * 100).toFixed(1)}%` : '—'}
                      </td>
                      <td className="py-3 pr-4">
                        {c.last_analysis ? <RiskBadge level={c.last_analysis.risk_level} size="sm" /> : <span className="text-xs text-slate-600">Not analyzed</span>}
                      </td>
                      <td className="py-3 pr-4"><StatusBadge status={c.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
              <span>Page {page} of {totalPages}</span>
              <div className="flex gap-2">
                <button
                  disabled={page <= 1}
                  onClick={() => goToPage(page - 1)}
                  className="flex items-center gap-1 rounded-lg border border-white/10 px-3 py-1.5 disabled:opacity-40 hover:bg-white/5"
                >
                  <ChevronLeft size={14} /> Prev
                </button>
                <button
                  disabled={page >= totalPages}
                  onClick={() => goToPage(page + 1)}
                  className="flex items-center gap-1 rounded-lg border border-white/10 px-3 py-1.5 disabled:opacity-40 hover:bg-white/5"
                >
                  Next <ChevronRight size={14} />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
