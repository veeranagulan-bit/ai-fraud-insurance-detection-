import { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, CartesianGrid, LineChart, Line } from 'recharts';
import { Cpu, CheckCircle2, Info } from 'lucide-react';
import * as api from '../api/endpoints';
import type { ModelPerformance as ModelPerformanceType, ModelBlock } from '../api/types';
import { friendlyError } from '../api/client';
import { ErrorBanner, Skeleton } from '../components/States';

export default function ModelPerformance() {
  const [data, setData] = useState<ModelPerformanceType | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.getModelPerformance().then(setData).catch((e) => setError(friendlyError(e, 'Unable to load model performance.')));
  }, []);

  if (error) return <ErrorBanner message={error} />;
  if (!data) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-64" />
        {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-56 w-full" />)}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">Model performance</h1>
        <p className="mt-1 text-sm text-slate-400">{data.scope}</p>
      </div>

      <div className="rounded-2xl border border-brand-500/20 bg-brand-500/5 p-4 text-sm text-slate-300">
        <span className="font-semibold text-brand-400">Best overall model:</span> {data.best_overall_model}
      </div>

      <ModelCard title="Machine Learning — Random Forest" block={data.models.random_forest_ml} />
      <ModelCard title="Machine Learning — Logistic Regression (baseline)" block={data.models.logistic_regression_ml} />
      <ModelCard title="Deep Learning — MLP (tabular + graph + GNN embeddings)" block={data.models.dl_mlp} />
      <ModelCard title="NLP — TF-IDF + Logistic Regression" block={data.models.nlp} />
      <ModelCard title="RNN — Claim event sequence (from-scratch NumPy)" block={data.models.rnn} showLoss />
      <ModelCard title="GNN — 2-layer GCN on policyholder network (from-scratch NumPy)" block={data.models.gnn} showGraphInfo />
    </div>
  );
}

/** RNN/GNN blocks return confusion_matrix as {tp,tn,fp,fn}; ML/DL blocks return it
 * as a 2x2 array. Normalize both into [[tn, fp], [fn, tp]] for consistent rendering. */
function normalizeConfusionMatrix(cm: ModelBlock['confusion_matrix']): number[] | null {
  if (!cm) return null;
  if (Array.isArray(cm)) return cm.flat();
  if (typeof cm === 'object' && 'tp' in cm) return [cm.tn, cm.fp, cm.fn, cm.tp];
  return null;
}

function ModelCard({ title, block, showLoss, showGraphInfo }: { title: string; block: ModelBlock; showLoss?: boolean; showGraphInfo?: boolean }) {
  const metricEntries = Object.entries(block.metrics || {});
  const confusionCells = normalizeConfusionMatrix(block.confusion_matrix);
  return (
    <div className="rounded-2xl border border-white/5 bg-navy-900/40 p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-ai-500/10 text-ai-400"><Cpu size={16} /></div>
          <h3 className="font-display text-sm font-semibold text-white">{title}</h3>
        </div>
        <span className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium ${block.live_inference ? 'bg-emerald-500/10 text-emerald-400' : 'bg-slate-500/10 text-slate-400'}`}>
          {block.live_inference && <CheckCircle2 size={11} />}
          {block.live_inference ? 'Live per-claim inference' : 'Training-run metrics only'}
        </span>
      </div>

      {block.note && (
        <p className="mb-4 flex items-start gap-2 rounded-lg bg-cyan-400/5 px-3 py-2 text-xs text-cyan-200/80">
          <Info size={13} className="mt-0.5 shrink-0" /> {block.note}
        </p>
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-6">
        {metricEntries.map(([k, v]) => (
          <div key={k} className="rounded-xl bg-white/[0.03] p-3">
            <p className="text-[10px] uppercase tracking-wide text-slate-500">{k.replaceAll('_', ' ')}</p>
            <p className="mt-1 font-display text-lg font-bold text-white">{typeof v === 'number' ? v.toFixed(v <= 1 ? 3 : 0) : v}</p>
          </div>
        ))}
      </div>

      {confusionCells && (
        <div className="mt-4">
          <p className="mb-2 text-[11px] uppercase tracking-wide text-slate-500">Confusion matrix</p>
          <div className="grid w-fit grid-cols-2 gap-1">
            {confusionCells.map((v, i) => (
              <div key={i} className={`flex h-14 w-20 flex-col items-center justify-center rounded-lg text-sm font-mono font-semibold ${i === 0 || i === 3 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}>
                {v}
                <span className="text-[9px] font-sans font-normal uppercase opacity-70">
                  {['True Neg', 'False Pos', 'False Neg', 'True Pos'][i]}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {block.top_features && block.top_features.length > 0 && (
        <div className="mt-4 h-56">
          <p className="mb-2 text-[11px] uppercase tracking-wide text-slate-500">Top features</p>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={block.top_features.map(([name, importance]) => ({ name, importance }))} layout="vertical" margin={{ left: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" horizontal={false} />
              <XAxis type="number" tick={{ fill: '#94a3b8', fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis dataKey="name" type="category" width={110} tick={{ fill: '#94a3b8', fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: '#121c3a', border: '1px solid #ffffff1a', borderRadius: 10, fontSize: 12 }} />
              <Bar dataKey="importance" fill="#8b5cf6" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {showLoss && block.loss_history && (
        <div className="mt-4 h-44">
          <p className="mb-2 text-[11px] uppercase tracking-wide text-slate-500">Training loss history</p>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={block.loss_history.map((loss, epoch) => ({ epoch, loss }))}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
              <XAxis dataKey="epoch" tick={{ fill: '#94a3b8', fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: '#121c3a', border: '1px solid #ffffff1a', borderRadius: 10, fontSize: 12 }} />
              <Line type="monotone" dataKey="loss" stroke="#22d3ee" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {showGraphInfo && (block.graph_nodes || block.architecture) && (
        <div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-400">
          {block.architecture && <span>Architecture: <span className="text-slate-200">{block.architecture}</span></span>}
          {block.graph_nodes !== undefined && <span>Nodes: <span className="text-slate-200">{block.graph_nodes}</span></span>}
          {block.graph_edges !== undefined && <span>Edges: <span className="text-slate-200">{block.graph_edges}</span></span>}
        </div>
      )}

      {block.comparison_ml_rf_auc !== undefined && (
        <p className="mt-3 text-xs text-slate-500">Comparison — Random Forest ML AUC: <span className="text-slate-300 font-mono">{block.comparison_ml_rf_auc}</span></p>
      )}
    </div>
  );
}
