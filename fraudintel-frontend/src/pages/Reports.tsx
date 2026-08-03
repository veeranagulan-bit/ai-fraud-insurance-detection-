import { NotAvailable } from '../components/States';

export default function Reports() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">Report center</h1>
        <p className="mt-1 text-sm text-slate-400">Generate and download fraud, investigation, and model performance reports.</p>
      </div>
      <NotAvailable
        feature="Report generation & export (PDF / CSV / Excel)"
        reason="The connected backend doesn't expose a report generation or export endpoint yet. Once added, this page will let you generate and download real reports — no placeholder downloads in the meantime."
      />
    </div>
  );
}
