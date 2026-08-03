import type { RiskLevel } from '../api/types';

export const RISK_STYLES: Record<RiskLevel, { bg: string; text: string; ring: string; dot: string; label: string }> = {
  LOW: { bg: 'bg-emerald-500/10', text: 'text-emerald-400', ring: 'ring-emerald-500/30', dot: 'bg-emerald-500', label: 'Low risk' },
  MEDIUM: { bg: 'bg-yellow-500/10', text: 'text-yellow-400', ring: 'ring-yellow-500/30', dot: 'bg-yellow-500', label: 'Medium risk' },
  HIGH: { bg: 'bg-orange-500/10', text: 'text-orange-400', ring: 'ring-orange-500/30', dot: 'bg-orange-500', label: 'High risk' },
  CRITICAL: { bg: 'bg-red-500/10', text: 'text-red-400', ring: 'ring-red-500/30', dot: 'bg-red-500', label: 'Critical risk' },
};

export const RISK_HEX: Record<RiskLevel, string> = {
  LOW: '#22c55e',
  MEDIUM: '#eab308',
  HIGH: '#f97316',
  CRITICAL: '#ef4444',
};

export const STATUS_STYLES: Record<string, { bg: string; text: string; label: string }> = {
  PENDING_REVIEW: { bg: 'bg-slate-500/10', text: 'text-slate-300', label: 'Pending review' },
  APPROVED: { bg: 'bg-emerald-500/10', text: 'text-emerald-400', label: 'Approved' },
  REJECTED: { bg: 'bg-red-500/10', text: 'text-red-400', label: 'Rejected' },
  ESCALATED: { bg: 'bg-orange-500/10', text: 'text-orange-400', label: 'Escalated' },
  UNDER_INVESTIGATION: { bg: 'bg-violet-500/10', text: 'text-violet-400', label: 'Under investigation' },
};

export function formatCurrency(n: number | null | undefined): string {
  if (n === null || n === undefined) return '—';
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);
}

export function formatPercent(n: number | null | undefined, digits = 1): string {
  if (n === null || n === undefined) return '—';
  return `${(n * 100).toFixed(digits)}%`;
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
  } catch {
    return iso;
  }
}

export function formatDateOnly(iso: string | null | undefined): string {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleDateString('en-IN', { dateStyle: 'medium' });
  } catch {
    return iso;
  }
}
