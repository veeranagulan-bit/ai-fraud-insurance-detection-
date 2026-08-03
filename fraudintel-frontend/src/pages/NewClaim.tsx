import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Loader2, Sparkles } from 'lucide-react';
import * as api from '../api/endpoints';
import type { NewClaimPayload } from '../api/types';
import { friendlyError } from '../api/client';

const CLAIM_TYPES = ['Health', 'Motor', 'Life', 'Property', 'Travel', 'Fire', 'Marine'];
const GENDERS = ['Male', 'Female', 'Other'];

const initial: NewClaimPayload = {
  policyholder_id: '',
  claim_type: 'Health',
  claim_amount: 0,
  claim_description: '',
  claim_date: new Date().toISOString().slice(0, 10),
  claimant_age: 30,
  annual_income: 500000,
  policy_tenure_months: 12,
  prior_claims_count: 0,
  city: '',
  gender: 'Other',
  occupation: '',
  agent_id: '',
  bank_account: '',
};

export default function NewClaim() {
  const navigate = useNavigate();
  const [form, setForm] = useState<NewClaimPayload>(initial);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ claim_id: string } | null>(null);
  const [analyzing, setAnalyzing] = useState(false);

  const set = <K extends keyof NewClaimPayload>(key: K, value: NewClaimPayload[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (form.claim_description.trim().length < 10) {
      setError('Claim description must be at least 10 characters.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.submitClaim(form);
      setResult(res);
    } catch (err) {
      setError(friendlyError(err, 'Could not submit this claim.'));
    } finally {
      setSubmitting(false);
    }
  };

  const runAnalysis = async () => {
    if (!result) return;
    setAnalyzing(true);
    try {
      await api.analyzeClaim(result.claim_id);
      navigate(`/claims/${result.claim_id}`);
    } catch (err) {
      setError(friendlyError(err, 'AI analysis failed.'));
    } finally {
      setAnalyzing(false);
    }
  };

  if (result) {
    return (
      <div className="mx-auto max-w-lg py-16 text-center">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-400">
          <CheckCircle2 size={32} />
        </div>
        <h1 className="font-display text-xl font-bold text-white">Claim submitted successfully</h1>
        <p className="mt-2 text-sm text-slate-400">
          Claim <span className="font-mono text-brand-400">{result.claim_id}</span> has been created and is pending review.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <button
            onClick={runAnalysis}
            disabled={analyzing}
            className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-brand-500 to-ai-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-brand-500/20 disabled:opacity-60"
          >
            {analyzing ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />}
            Run AI fraud analysis
          </button>
          <button
            onClick={() => navigate(`/claims/${result.claim_id}`)}
            className="rounded-xl border border-white/10 px-5 py-2.5 text-sm font-medium text-slate-300 hover:bg-white/5"
          >
            View claim
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">New claim</h1>
        <p className="mt-1 text-sm text-slate-400">Submit a new insurance claim for review and AI fraud analysis.</p>
      </div>

      {error && <p className="rounded-xl bg-red-500/10 px-4 py-2.5 text-sm text-red-300">{error}</p>}

      <form onSubmit={handleSubmit} className="space-y-6">
        <Section title="Policyholder">
          <Grid>
            <Text label="Policyholder ID" required value={form.policyholder_id} onChange={(v) => set('policyholder_id', v)} placeholder="PH100234" />
            <NumberField label="Age" required value={form.claimant_age} onChange={(v) => set('claimant_age', v)} min={18} max={100} />
            <Select label="Gender" value={form.gender!} onChange={(v) => set('gender', v)} options={GENDERS} />
            <Text label="Occupation" value={form.occupation!} onChange={(v) => set('occupation', v)} placeholder="Software Engineer" />
            <Text label="City" value={form.city!} onChange={(v) => set('city', v)} placeholder="Chennai" />
            <NumberField label="Annual income (₹)" required value={form.annual_income} onChange={(v) => set('annual_income', v)} min={0} />
          </Grid>
        </Section>

        <Section title="Policy">
          <Grid>
            <NumberField label="Policy tenure (months)" required value={form.policy_tenure_months} onChange={(v) => set('policy_tenure_months', v)} min={0} />
            <NumberField label="Prior claims count" required value={form.prior_claims_count} onChange={(v) => set('prior_claims_count', v)} min={0} />
            <Text label="Agent ID" value={form.agent_id!} onChange={(v) => set('agent_id', v)} placeholder="AGT4021" />
            <Text label="Bank account" value={form.bank_account!} onChange={(v) => set('bank_account', v)} placeholder="XXXXXXXXXX1234" />
          </Grid>
        </Section>

        <Section title="Claim">
          <Grid>
            <Select label="Claim type" required value={form.claim_type} onChange={(v) => set('claim_type', v)} options={CLAIM_TYPES} />
            <NumberField label="Claim amount (₹)" required value={form.claim_amount} onChange={(v) => set('claim_amount', v)} min={1} />
            <Date_ label="Claim date" required value={form.claim_date} onChange={(v) => set('claim_date', v)} />
          </Grid>
          <div className="mt-4">
            <label className="mb-1.5 flex items-center justify-between text-xs font-medium text-slate-400">
              Claim description
              <span className="text-slate-600">{form.claim_description.length}/2000 · min 10 chars</span>
            </label>
            <textarea
              required
              minLength={10}
              maxLength={2000}
              rows={4}
              value={form.claim_description}
              onChange={(e) => set('claim_description', e.target.value)}
              placeholder="Describe what happened, when, and any relevant details…"
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-brand-500/50 focus:outline-none"
            />
          </div>
        </Section>

        <button
          type="submit"
          disabled={submitting}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-500 to-ai-500 py-3 text-sm font-semibold text-white shadow-lg shadow-brand-500/20 disabled:opacity-60"
        >
          {submitting && <Loader2 size={16} className="animate-spin" />}
          Submit claim
        </button>
      </form>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-white/5 bg-navy-900/40 p-5">
      <h3 className="mb-4 font-display text-sm font-semibold text-white">{title}</h3>
      {children}
    </div>
  );
}
function Grid({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">{children}</div>;
}
function FieldWrap({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-medium text-slate-400">
        {label} {required && <span className="text-red-400">*</span>}
      </label>
      {children}
    </div>
  );
}
const inputClass = 'w-full rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-brand-500/50 focus:outline-none';

function Text({ label, value, onChange, placeholder, required }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; required?: boolean }) {
  return (
    <FieldWrap label={label} required={required}>
      <input required={required} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={inputClass} />
    </FieldWrap>
  );
}
function NumberField({ label, value, onChange, min, max, required }: { label: string; value: number; onChange: (v: number) => void; min?: number; max?: number; required?: boolean }) {
  return (
    <FieldWrap label={label} required={required}>
      <input type="number" required={required} value={value} min={min} max={max} onChange={(e) => onChange(window.Number(e.target.value))} className={inputClass} />
    </FieldWrap>
  );
}
function Date_({ label, value, onChange, required }: { label: string; value: string; onChange: (v: string) => void; required?: boolean }) {
  return (
    <FieldWrap label={label} required={required}>
      <input type="date" required={required} value={value} max={new Date().toISOString().slice(0, 10)} onChange={(e) => onChange(e.target.value)} className={inputClass} />
    </FieldWrap>
  );
}
function Select({ label, value, onChange, options, required }: { label: string; value: string; onChange: (v: string) => void; options: string[]; required?: boolean }) {
  return (
    <FieldWrap label={label} required={required}>
      <select value={value} onChange={(e) => onChange(e.target.value)} className={inputClass}>
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    </FieldWrap>
  );
}
