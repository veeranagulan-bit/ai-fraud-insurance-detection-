import { useAuth } from '../context/AuthContext';
import { NotAvailable } from '../components/States';

export default function Settings() {
  const { user } = useAuth();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">Profile & settings</h1>
        <p className="mt-1 text-sm text-slate-400">Your account details on FraudIntel AI.</p>
      </div>

      <div className="rounded-2xl border border-white/5 bg-navy-900/40 p-6">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-ai-500 text-lg font-bold text-white">
            {user?.display_name?.[0]}
          </div>
          <div>
            <p className="font-display text-lg font-semibold text-white">{user?.display_name}</p>
            <p className="text-sm text-slate-400">{user?.username}</p>
            <span className="mt-1 inline-block rounded-full bg-brand-500/10 px-2.5 py-0.5 text-xs font-medium text-brand-400">{user?.role}</span>
          </div>
        </div>
      </div>

      <NotAvailable
        feature="Editing profile details, changing password, or uploading a profile photo"
        reason="The connected backend's auth API only supports login/logout right now — there's no profile update endpoint to wire this up to yet."
      />
    </div>
  );
}
