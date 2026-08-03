import { NavLink } from 'react-router-dom';
import { useState } from 'react';
import {
  LayoutDashboard, FileText, ShieldAlert, BrainCircuit, Search, Network,
  BarChart3, ClipboardList, ChevronLeft, ChevronRight, ShieldCheck, ChevronDown,
} from 'lucide-react';

interface NavItem {
  label: string;
  to?: string;
  icon: React.ReactNode;
  children?: { label: string; to: string }[];
}

const NAV: NavItem[] = [
  { label: 'Dashboard', to: '/', icon: <LayoutDashboard size={18} /> },
  {
    label: 'Claims',
    icon: <FileText size={18} />,
    children: [
      { label: 'All claims', to: '/claims' },
      { label: 'New claim', to: '/claims/new' },
      { label: 'High risk claims', to: '/claims?risk_level=HIGH' },
      { label: 'Pending review', to: '/claims?status=PENDING_REVIEW' },
      { label: 'Escalated', to: '/claims?status=ESCALATED' },
    ],
  },
  {
    label: 'AI Intelligence',
    icon: <BrainCircuit size={18} />,
    children: [
      { label: 'Model performance', to: '/intelligence/models' },
      { label: 'Generative AI', to: '/intelligence/genai' },
      { label: 'Agentic AI', to: '/intelligence/agent' },
    ],
  },
  {
    label: 'Investigations',
    icon: <Search size={18} />,
    children: [
      { label: 'Investigation queue', to: '/investigations' },
    ],
  },
  {
    label: 'Network Intelligence',
    icon: <Network size={18} />,
    children: [
      { label: 'Fraud network', to: '/network' },
    ],
  },
  { label: 'Analytics', to: '/analytics', icon: <BarChart3 size={18} /> },
  { label: 'Audit Logs', to: '/audit', icon: <ClipboardList size={18} /> },
  { label: 'Reports', to: '/reports', icon: <ShieldAlert size={18} /> },
];

export function Sidebar({ collapsed, setCollapsed, mobileOpen, setMobileOpen }: {
  collapsed: boolean;
  setCollapsed: (v: boolean) => void;
  mobileOpen: boolean;
  setMobileOpen: (v: boolean) => void;
}) {
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({ Claims: true });

  const toggleGroup = (label: string) => setOpenGroups((s) => ({ ...s, [label]: !s[label] }));

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}
      <aside
        className={`fixed z-50 flex h-full flex-col border-r border-white/5 bg-navy-900 transition-all duration-200 lg:static lg:z-auto
        ${collapsed ? 'lg:w-[76px]' : 'lg:w-[248px]'}
        ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        w-[248px]`}
      >
        <div className="flex h-16 items-center gap-2.5 border-b border-white/5 px-4">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-brand-500 to-ai-500 text-white shadow-lg shadow-brand-500/20">
            <ShieldCheck size={19} />
          </div>
          {!collapsed && (
            <div className="min-w-0 font-display leading-tight">
              <p className="truncate text-sm font-bold text-white">FraudIntel AI</p>
              <p className="truncate text-[10px] uppercase tracking-widest text-slate-500">Investigation Platform</p>
            </div>
          )}
        </div>

        <nav className="flex-1 overflow-y-auto px-2.5 py-4 space-y-1">
          {NAV.map((item) =>
            item.children ? (
              <div key={item.label}>
                <button
                  onClick={() => toggleGroup(item.label)}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-400 hover:bg-white/5 hover:text-white transition-colors"
                >
                  <span className="shrink-0">{item.icon}</span>
                  {!collapsed && (
                    <>
                      <span className="flex-1 text-left truncate">{item.label}</span>
                      <ChevronDown
                        size={14}
                        className={`shrink-0 transition-transform ${openGroups[item.label] ? 'rotate-180' : ''}`}
                      />
                    </>
                  )}
                </button>
                {!collapsed && openGroups[item.label] && (
                  <div className="ml-[19px] mt-0.5 space-y-0.5 border-l border-white/5 pl-4">
                    {item.children.map((c) => (
                      <NavLink
                        key={c.to}
                        to={c.to}
                        end
                        onClick={() => setMobileOpen(false)}
                        className={({ isActive }) =>
                          `block rounded-lg px-3 py-2 text-[13px] transition-colors ${
                            isActive ? 'bg-brand-500/15 text-brand-400 font-medium' : 'text-slate-400 hover:bg-white/5 hover:text-white'
                          }`
                        }
                      >
                        {c.label}
                      </NavLink>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <NavLink
                key={item.to}
                to={item.to!}
                end
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                    isActive ? 'bg-brand-500/15 text-brand-400' : 'text-slate-400 hover:bg-white/5 hover:text-white'
                  }`
                }
              >
                <span className="shrink-0">{item.icon}</span>
                {!collapsed && <span className="truncate">{item.label}</span>}
              </NavLink>
            )
          )}
        </nav>

        <button
          onClick={() => setCollapsed(!collapsed)}
          className="hidden lg:flex items-center justify-center gap-2 border-t border-white/5 py-3 text-xs text-slate-500 hover:text-slate-300 transition-colors"
        >
          {collapsed ? <ChevronRight size={15} /> : <><ChevronLeft size={15} /> Collapse</>}
        </button>
      </aside>
    </>
  );
}
