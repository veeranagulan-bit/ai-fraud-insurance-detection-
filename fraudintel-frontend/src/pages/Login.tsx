import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { ShieldCheck, Loader2, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { friendlyError } from '../api/client';

const DEMO_ACCOUNTS = [
  { label: 'Fraud Analyst', username: 'analyst@fraudguard.ai', password: 'analyst123' },
  { label: 'Investigator', username: 'investigator@fraudguard.ai', password: 'investigate123' },
  { label: 'Admin', username: 'admin@fraudguard.ai', password: 'admin123' },
];

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const from = (location.state as any)?.from?.pathname || '/';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await login(username, password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(friendlyError(err, 'Invalid email or password.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-navy-950 px-4">
      <div className="pointer-events-none absolute -top-40 -left-40 h-96 w-96 rounded-full bg-brand-500/20 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-40 -right-40 h-96 w-96 rounded-full bg-ai-500/20 blur-[120px]" />

      <div className="relative w-full max-w-[420px]">
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-ai-500 shadow-lg shadow-brand-500/30">
            <ShieldCheck size={28} className="text-white" />
          </div>
          <h1 className="font-display text-2xl font-bold text-white">FraudIntel AI</h1>
          <p className="mt-1 text-sm text-slate-400">Insurance fraud detection & investigation platform</p>
        </div>

        <form onSubmit={handleSubmit} className="glass rounded-2xl p-7 shadow-2xl shadow-black/40">
          <div className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-400">Email</label>
              <input
                type="email"
                required
                autoFocus
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="you@fraudguard.ai"
                className="w-full rounded-xl border border-white/10 bg-navy-950/60 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-600 focus:border-brand-500/60 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-400">Password</label>
              <div className="relative">
                <input
                  type={showPw ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-white/10 bg-navy-950/60 px-3.5 py-2.5 pr-10 text-sm text-white placeholder:text-slate-600 focus:border-brand-500/60 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                >
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {error && <p className="rounded-lg bg-red-500/10 px-3 py-2 text-xs text-red-300">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-500 to-ai-500 py-2.5 text-sm font-semibold text-white shadow-lg shadow-brand-500/25 transition-transform hover:scale-[1.01] active:scale-[0.99] disabled:opacity-60"
            >
              {loading && <Loader2 size={16} className="animate-spin" />}
              Sign in
            </button>
          </div>
        </form>

        <div className="mt-5 rounded-xl border border-white/5 bg-white/[0.03] p-4">
          <p className="mb-2.5 text-[11px] font-medium uppercase tracking-wide text-slate-500">Demo accounts</p>
          <div className="space-y-1.5">
            {DEMO_ACCOUNTS.map((a) => (
              <button
                key={a.username}
                type="button"
                onClick={() => { setUsername(a.username); setPassword(a.password); }}
                className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs text-slate-400 hover:bg-white/5 hover:text-white transition-colors"
              >
                <span className="font-medium">{a.label}</span>
                <span className="font-mono text-slate-600">{a.username}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
