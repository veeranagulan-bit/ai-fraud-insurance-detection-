import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';

function useCountUp(target: number, duration = 700) {
  const [value, setValue] = useState(0);
  const startRef = useRef<number | null>(null);
  useEffect(() => {
    let raf: number;
    const step = (t: number) => {
      if (startRef.current === null) startRef.current = t;
      const progress = Math.min(1, (t - startRef.current) / duration);
      setValue(Math.round(target * (1 - Math.pow(1 - progress, 3))));
      if (progress < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return value;
}

export function KpiCard({
  label,
  value,
  suffix = '',
  icon,
  accent = 'brand',
  onClick,
  sublabel,
}: {
  label: string;
  value: number;
  suffix?: string;
  icon?: ReactNode;
  accent?: 'brand' | 'ai' | 'risk-low' | 'risk-medium' | 'risk-high' | 'risk-critical' | 'cyan';
  onClick?: () => void;
  sublabel?: string;
}) {
  const animated = useCountUp(value);
  const accentMap: Record<string, string> = {
    brand: 'from-brand-500/20 to-transparent text-brand-400',
    ai: 'from-ai-500/20 to-transparent text-ai-400',
    cyan: 'from-cyan-400/20 to-transparent text-cyan-400',
    'risk-low': 'from-emerald-500/20 to-transparent text-emerald-400',
    'risk-medium': 'from-yellow-500/20 to-transparent text-yellow-400',
    'risk-high': 'from-orange-500/20 to-transparent text-orange-400',
    'risk-critical': 'from-red-500/20 to-transparent text-red-400',
  };
  return (
    <button
      onClick={onClick}
      disabled={!onClick}
      className={`group relative overflow-hidden rounded-2xl border border-white/5 bg-navy-900/50 p-5 text-left transition-all duration-200 ${
        onClick ? 'hover:border-white/15 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-black/30 cursor-pointer' : 'cursor-default'
      }`}
    >
      <div className={`pointer-events-none absolute inset-0 bg-gradient-to-br opacity-60 ${accentMap[accent]}`} />
      <div className="relative flex items-start justify-between">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{label}</p>
        {icon && <div className={accentMap[accent].split(' ').pop()}>{icon}</div>}
      </div>
      <p className="relative mt-3 font-display text-3xl font-bold text-white tabular-nums">
        {animated.toLocaleString('en-IN')}
        {suffix}
      </p>
      {sublabel && <p className="relative mt-1 text-xs text-slate-500">{sublabel}</p>}
    </button>
  );
}
