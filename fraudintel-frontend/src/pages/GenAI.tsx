import { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, CartesianGrid, Legend } from 'recharts';
import { Wand2, Loader2, FlaskConical } from 'lucide-react';
import * as api from '../api/endpoints';
import type { GenAISummary, SyntheticClaim } from '../api/types';
import { friendlyError } from '../api/client';
import { ErrorBanner, Skeleton } from '../components/States';

export default function GenAI() {
  const [summary, setSummary] = useState<GenAISummary | null>(null);
  const [synthetic, setSynthetic] = useState<SyntheticClaim[]>([]);
  const [cursor, setCursor] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    Promise.all([api.getGenAISummary(), api.getSyntheticClaims(50)])
      .then(([s, sc]) => { setSummary(s); setSynthetic(sc.items); })
      .catch((e) => setError(friendlyError(e, 'Unable to load Generative AI results.')));
  }, []);

  const generateNext = () => {
    setGenerating(true);
    setTimeout(() => {
      setCursor((c) => (c + 1) % Math.max(1, synthetic.length));
      setGenerating(false);
    }, 500);
  };

  if (error) return <ErrorBanner message={error} />;
  if (!summary) {
    return <div className="space-y-4"><Skeleton className="h-8 w-64" />{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-48 w-full" />)}</div>;
  }

  const comparisonData = Object.keys(summary.baseline_metrics_real_data_only).map((k) => ({
    metric: k,
    baseline: summary.baseline_metrics_real_data_only[k],
    augmented: summary.augmented_metrics_with_genai_synthetic[k],
  }));

  const current = synthetic[cursor];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">Generative AI</h1>
        <p className="mt-1 text-sm text-slate-400">Synthetic fraud case generation used to stress-test and augment the detection models.</p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Synthetic cases generated" value={summary.n_synthetic_generated.toLocaleString()} accent="ai" />
        <Stat label="Detection rate on novel synthetic fraud" value={`${(summary.stress_test_detection_rate_on_novel_synth_fraud * 100).toFixed(1)}%`} accent="cyan" />
        <Stat label="Mean predicted probability" value={`${(summary.stress_test_mean_predicted_probability * 100).toFixed(1)}%`} accent="brand" />
        <Stat label="Metrics tracked" value={Object.keys(summary.baseline_metrics_real_data_only).length} accent="risk-medium" />
      </div>

      <div className="rounded-2xl border border-white/5 bg-navy-900/40 p-5">
        <h3 className="mb-1 font-display text-sm font-semibold text-white">Baseline vs. GenAI-augmented performance</h3>
        <p className="mb-4 text-xs text-slate-500">Model metrics trained on real data only vs. real data + synthetic fraud cases</p>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={comparisonData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
              <XAxis dataKey="metric" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: '#121c3a', border: '1px solid #ffffff1a', borderRadius: 10, fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="baseline" name="Real data only" fill="#3b6bf6" radius={[6, 6, 0, 0]} />
              <Bar dataKey="augmented" name="Real + synthetic" fill="#8b5cf6" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-2xl border border-white/5 bg-navy-900/40 p-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="font-display text-sm font-semibold text-white">Synthetic fraud case explorer</h3>
            <p className="text-xs text-slate-500">Browsing {synthetic.length} pre-generated synthetic claims from the GenAI pipeline</p>
          </div>
          <button
            onClick={generateNext}
            disabled={generating || synthetic.length === 0}
            className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-ai-500 to-brand-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-ai-500/20 disabled:opacity-60"
          >
            {generating ? <Loader2 size={15} className="animate-spin" /> : <Wand2 size={15} />}
            Show next synthetic case
          </button>
        </div>

        {current ? (
          <div className="rounded-xl border border-ai-500/15 bg-ai-500/5 p-4">
            <div className="mb-3 flex items-center gap-2 text-ai-400">
              <FlaskConical size={15} />
              <span className="text-xs font-semibold uppercase tracking-wide">Synthetic case {cursor + 1} of {synthetic.length}</span>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {Object.entries(current).slice(0, 8).map(([k, v]) => (
                <div key={k}>
                  <p className="text-[10px] uppercase tracking-wide text-slate-500">{k.replaceAll('_', ' ')}</p>
                  <p className="mt-0.5 truncate text-sm text-slate-200">{String(v)}</p>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <p className="text-sm text-slate-500">No synthetic claims available.</p>
        )}

        {summary.sample_synthetic_texts?.length > 0 && (
          <div className="mt-5">
            <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-500">Sample synthetic claim descriptions</p>
            <div className="space-y-2">
              {summary.sample_synthetic_texts.slice(0, 5).map((t, i) => (
                <p key={i} className="rounded-lg bg-white/[0.03] px-3 py-2 text-sm text-slate-400">{t}</p>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value, accent }: { label: string; value: string | number; accent: string }) {
  const colorMap: Record<string, string> = { ai: 'text-ai-400', cyan: 'text-cyan-400', brand: 'text-brand-400', 'risk-medium': 'text-yellow-400' };
  return (
    <div className="rounded-2xl border border-white/5 bg-navy-900/40 p-5">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{label}</p>
      <p className={`mt-2 font-display text-2xl font-bold ${colorMap[accent]}`}>{value}</p>
    </div>
  );
}
