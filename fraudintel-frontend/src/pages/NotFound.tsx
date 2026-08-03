import { Link } from 'react-router-dom';
import { ShieldOff } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center text-center">
      <ShieldOff size={40} className="mb-4 text-slate-600" />
      <h1 className="font-display text-2xl font-bold text-white">Page not found</h1>
      <p className="mt-2 text-sm text-slate-400">The page you're looking for doesn't exist.</p>
      <Link to="/" className="mt-5 rounded-xl bg-brand-500 px-4 py-2 text-sm font-semibold text-white">Back to dashboard</Link>
    </div>
  );
}
