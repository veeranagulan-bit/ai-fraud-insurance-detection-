import type { RiskLevel } from '../api/types';
import { RISK_STYLES, RISK_HEX } from '../lib/format';

export function RiskBadge({ level, size = 'md' }: { level: RiskLevel; size?: 'sm' | 'md' }) {
  const s = RISK_STYLES[level];
  const pad = size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs';
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full ring-1 font-medium font-mono uppercase tracking-wide ${s.bg} ${s.text} ${s.ring} ${pad}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
      {level}
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const s = {
    PENDING_REVIEW: { bg: 'bg-slate-500/10', text: 'text-slate-300', label: 'Pending review' },
    APPROVED: { bg: 'bg-emerald-500/10', text: 'text-emerald-400', label: 'Approved' },
    REJECTED: { bg: 'bg-red-500/10', text: 'text-red-400', label: 'Rejected' },
    ESCALATED: { bg: 'bg-orange-500/10', text: 'text-orange-400', label: 'Escalated' },
    UNDER_INVESTIGATION: { bg: 'bg-violet-500/10', text: 'text-violet-400', label: 'Under investigation' },
  }[status] ?? { bg: 'bg-slate-500/10', text: 'text-slate-300', label: status };
  return (
    <span className={`inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ${s.bg} ${s.text}`}>
      {s.label}
    </span>
  );
}

/** The app's signature element: an animated conic-gradient risk ring used
 * on the dashboard and claim detail workspace. */
export function RiskGauge({
  probability,
  level,
  size = 140,
}: {
  probability: number;
  level: RiskLevel;
  size?: number;
}) {
  const pct = Math.max(0, Math.min(1, probability));
  const deg = pct * 360;
  const color = RISK_HEX[level];
  const stroke = size * 0.09;

  return (
    <div
      className="relative flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
    >
      <div
        className="absolute inset-0 rounded-full transition-[background] duration-700 ease-out"
        style={{
          background: `conic-gradient(${color} ${deg}deg, rgba(255,255,255,0.06) ${deg}deg)`,
        }}
      />
      <div
        className="absolute rounded-full bg-navy-900"
        style={{ inset: stroke }}
      />
      <div className="relative flex flex-col items-center">
        <span className="font-display text-3xl font-bold tabular-nums" style={{ color }}>
          {Math.round(pct * 100)}%
        </span>
        <span className="mt-1 text-[10px] uppercase tracking-widest text-slate-400 font-mono">{level}</span>
      </div>
    </div>
  );
}
