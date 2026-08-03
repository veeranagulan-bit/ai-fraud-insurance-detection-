import { useState } from 'react';
import { Search, Network as NetworkIcon, Loader2 } from 'lucide-react';
import * as api from '../api/endpoints';
import type { ClaimNetwork } from '../api/types';
import { friendlyError } from '../api/client';
import { EmptyState, ErrorBanner } from '../components/States';

export default function FraudNetwork() {
  const [query, setQuery] = useState('');
  const [network, setNetwork] = useState<ClaimNetwork | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searched, setSearched] = useState(false);

  const search = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    setError(null);
    setSearched(true);
    try {
      const results = await api.listClaims({ q: query.trim(), page: 1, page_size: 1 });
      if (results.items.length === 0) {
        setNetwork(null);
        setError('No claim found matching that search.');
        return;
      }
      const net = await api.getClaimNetwork(results.items[0].claim_id);
      setNetwork(net);
    } catch (err) {
      setError(friendlyError(err, 'Could not load network data.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">Fraud network intelligence</h1>
        <p className="mt-1 text-sm text-slate-400">Explore shared-agent, shared-address, and shared-account relationships for any policyholder.</p>
      </div>

      <form onSubmit={search} className="relative max-w-md">
        <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search claim ID or policyholder ID…"
          className="w-full rounded-xl border border-white/10 bg-white/5 py-2.5 pl-9 pr-24 text-sm text-white placeholder:text-slate-500 focus:border-brand-500/50 focus:outline-none"
        />
        <button className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-1.5 rounded-lg bg-brand-500 px-3 py-1.5 text-xs font-semibold text-white">
          {loading ? <Loader2 size={13} className="animate-spin" /> : 'Search'}
        </button>
      </form>

      {error && <ErrorBanner message={error} />}

      {!searched && (
        <EmptyState
          icon={<NetworkIcon size={20} />}
          title="Search for a claim or policyholder to explore its network"
          description="Network intelligence is computed per-claim from shared agents, addresses, and bank accounts. A portfolio-wide cluster map isn't exposed by the backend yet."
        />
      )}

      {network && (
        <div className="rounded-2xl border border-white/5 bg-navy-900/40 p-6">
          <div className="mb-4 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-ai-500/20 to-brand-500/20 text-ai-400">
              <NetworkIcon size={20} />
            </div>
            <div>
              <h3 className="font-display text-sm font-semibold text-white">Policyholder {network.policyholder_id}</h3>
              <p className="text-xs text-slate-500">Via claim {network.claim_id}</p>
              {network.is_ring_member && <p className="text-xs font-medium text-red-400">Flagged as a fraud ring member</p>}
            </div>
          </div>
          {network.neighbors.length === 0 ? (
            <EmptyState title="No suspicious relationships detected" />
          ) : (
            <div className="space-y-2">
              {network.neighbors.map((n) => (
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
      )}
    </div>
  );
}
