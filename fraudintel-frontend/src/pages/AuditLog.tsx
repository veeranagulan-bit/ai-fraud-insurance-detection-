import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import * as api from '../api/endpoints';
import type { AuditEntry } from '../api/types';
import { friendlyError } from '../api/client';
import { EmptyState, ErrorBanner, TableSkeleton } from '../components/States';
import { formatDate } from '../lib/format';

export default function AuditLog() {
  const navigate = useNavigate();
  const [items, setItems] = useState<AuditEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [claimId, setClaimId] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const pageSize = 30;

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    api.getAuditLog(claimId || undefined, page, pageSize)
      .then((r) => { setItems(r.items); setTotal(r.total); })
      .catch((e) => setError(friendlyError(e, 'Unable to load the audit log.')))
      .finally(() => setLoading(false));
  }, [claimId, page]);

  useEffect(() => { load(); }, [load]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">Audit logs</h1>
        <p className="mt-1 text-sm text-slate-400">Complete history of every action taken across the platform.</p>
      </div>

      <form
        onSubmit={(e) => { e.preventDefault(); setClaimId(search); setPage(1); }}
        className="relative max-w-md"
      >
        <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter by claim ID (e.g. CLM123456)"
          className="w-full rounded-xl border border-white/10 bg-white/5 py-2 pl-9 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-brand-500/50 focus:outline-none"
        />
      </form>

      {error && <ErrorBanner message={error} onRetry={load} />}

      <div className="rounded-2xl border border-white/5 bg-navy-900/40 p-5">
        {loading ? (
          <TableSkeleton rows={10} />
        ) : items.length === 0 ? (
          <EmptyState title="No activity found" description="Try clearing the claim ID filter." />
        ) : (
          <>
            <div className="space-y-3">
              {items.map((entry) => (
                <div key={entry.id} className="flex gap-3 border-b border-white/5 pb-3 last:border-0">
                  <div className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand-500" />
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-medium text-slate-200">
                        {entry.action.replaceAll('_', ' ')}{' '}
                        <button onClick={() => navigate(`/claims/${entry.claim_id}`)} className="font-mono text-xs text-brand-400 hover:underline">
                          {entry.claim_id}
                        </button>
                      </p>
                      <span className="text-xs text-slate-500">{formatDate(entry.created_at)}</span>
                    </div>
                    <p className="text-xs text-slate-500">By {entry.user_name}{entry.previous_status && ` · ${entry.previous_status} → ${entry.new_status}`}</p>
                    <p className="mt-0.5 text-sm text-slate-400">{entry.description}</p>
                  </div>
                </div>
              ))}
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
