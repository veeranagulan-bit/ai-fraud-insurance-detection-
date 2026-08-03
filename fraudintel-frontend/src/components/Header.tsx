import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Menu, Search, Wifi, WifiOff, ChevronDown, LogOut, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { client } from '../api/client';

export function Header({ onMenuClick }: { onMenuClick: () => void }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [apiOnline, setApiOnline] = useState<boolean | null>(null);

  useEffect(() => {
    let cancelled = false;
    const check = () => {
      client
        .get('/api/health')
        .then(() => !cancelled && setApiOnline(true))
        .catch(() => !cancelled && setApiOnline(false));
    };
    check();
    const id = setInterval(check, 30000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, []);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        document.getElementById('global-search')?.focus();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) navigate(`/claims?q=${encodeURIComponent(query.trim())}`);
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-white/5 bg-navy-950/80 px-4 backdrop-blur-md lg:px-6">
      <button onClick={onMenuClick} className="rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white lg:hidden">
        <Menu size={20} />
      </button>

      <form onSubmit={submitSearch} className="relative hidden max-w-md flex-1 sm:block">
        <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
        <input
          id="global-search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search claim ID, policyholder, agent…"
          className="w-full rounded-xl border border-white/5 bg-white/5 py-2 pl-9 pr-14 text-sm text-white placeholder:text-slate-500 focus:border-brand-500/50 focus:bg-navy-900 focus:outline-none transition-colors"
        />
        <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded border border-white/10 bg-white/5 px-1.5 py-0.5 text-[10px] text-slate-500 font-mono">
          ⌘K
        </kbd>
      </form>

      <div className="ml-auto flex items-center gap-2 sm:gap-3">
        <div
          className={`hidden items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium sm:flex ${
            apiOnline === null ? 'bg-white/5 text-slate-400' : apiOnline ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'
          }`}
          title={apiOnline ? 'Connected to the FraudIntel API' : 'Cannot reach the FraudIntel API'}
        >
          {apiOnline ? <Wifi size={12} /> : <WifiOff size={12} />}
          {apiOnline === null ? 'Checking…' : apiOnline ? 'API connected' : 'API offline'}
        </div>

        <div className="relative">
          <button
            onClick={() => setMenuOpen((v) => !v)}
            className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-white/5 transition-colors"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-ai-500 text-xs font-bold text-white">
              {user?.display_name?.[0] ?? 'U'}
            </div>
            <div className="hidden text-left leading-tight sm:block">
              <p className="text-xs font-medium text-white">{user?.display_name}</p>
              <p className="text-[10px] text-slate-500">{user?.role}</p>
            </div>
            <ChevronDown size={14} className="hidden text-slate-500 sm:block" />
          </button>
          {menuOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
              <div className="absolute right-0 z-20 mt-2 w-56 overflow-hidden rounded-xl border border-white/10 bg-navy-800 shadow-xl">
                <div className="border-b border-white/5 px-4 py-3">
                  <p className="text-sm font-medium text-white">{user?.display_name}</p>
                  <p className="text-xs text-slate-500">{user?.username}</p>
                </div>
                <button
                  onClick={() => { setMenuOpen(false); navigate('/settings'); }}
                  className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm text-slate-300 hover:bg-white/5"
                >
                  <User size={15} /> Profile & settings
                </button>
                <button
                  onClick={logout}
                  className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm text-red-400 hover:bg-red-500/10"
                >
                  <LogOut size={15} /> Log out
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
