import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Briefcase,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  FilePlus2,
  FolderKanban,
  LayoutDashboard,
  PieChart,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../api';

const NAV_ITEMS = [
  { to: '/client-dashboard', label: 'Client Dashboard', icon: LayoutDashboard, roles: ['Client', 'Admin', 'Manager'] },
  { to: '/freelancer-dashboard', label: 'Freelancer Dashboard', icon: Briefcase, roles: ['Freelancer', 'Admin', 'Manager'] },
  { to: '/post-project', label: 'Post a Project', icon: FilePlus2, roles: ['Client'] },
  { to: '/projects/1', label: 'Project Details (Demo)', icon: ClipboardList },
  { to: '/projects/1/proposals', label: 'Compare Proposals', icon: UserCheck },
  { to: '/projects/1/workspace', label: 'Project Workspace', icon: FolderKanban, highlight: true },
  { to: '/freelancers', label: 'Freelancer Profile', icon: Users },
  { to: '/payments-reviews', label: 'Payments & Reviews', icon: CreditCard },
  { to: '/admin', label: 'Admin Dashboard', icon: ShieldCheck, roles: ['Admin'] },
  { to: '/reports', label: 'Manager Reports', icon: PieChart, roles: ['Manager', 'Admin'] },
];

export default function Layout({ children }) {
  const { users, currentUser, currentUserId, switchUser, loadUsers } = useAuth();
  const [resetting, setResetting] = useState(false);
  const [toast, setToast] = useState(null);
  const navigate = useNavigate();

  const handleResetDemo = async () => {
    setResetting(true);
    try {
      await apiRequest('/demo/reset', { method: 'POST' });
      await loadUsers();
      switchUser(1);
      setToast('Demo database reset to initial state (Warehouse Project Open with 2 Proposals).');
      navigate('/projects/1/proposals');
      setTimeout(() => setToast(null), 4000);
    } catch (err) {
      setToast(err.message);
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 lg:px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <NavLink to="/" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <div className="text-base font-extrabold tracking-tight text-slate-900 leading-none">
                SignOff <span className="text-indigo-600">AI</span>
              </div>
              <div className="text-[11px] text-slate-500 font-medium mt-0.5">
                Milestone Approval & Payment Tracking
              </div>
            </div>
          </NavLink>

          <NavLink
            to="/projects/1/workspace"
            className="hidden md:inline-flex items-center gap-1.5 ml-4 px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 text-xs font-semibold border border-indigo-200 transition"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Demo: Warehouse Product Counting
          </NavLink>
        </div>

        <div className="flex items-center gap-3">
          {/* Active Role / User Switcher */}
          <div className="flex items-center gap-2 bg-slate-100 border border-slate-200 rounded-lg px-2.5 py-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 hidden sm:inline">
              Acting as:
            </span>
            <select
              aria-label="Switch active user account"
              value={currentUserId}
              onChange={(e) => switchUser(e.target.value)}
              className="bg-transparent text-xs sm:text-sm font-semibold text-slate-800 focus:outline-none cursor-pointer"
            >
              {users.map((u) => (
                <option key={u.UserId} value={u.UserId}>
                  {u.FullName} ({u.Role}){u.IsActive ? '' : ' [Inactive]'}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleResetDemo}
            disabled={resetting}
            title="Reset database back to initial seeded state"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition cursor-pointer disabled:opacity-50"
          >
            <RotateCcw className={`w-3.5 h-3.5 ${resetting ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Reset Demo</span>
          </button>
        </div>
      </header>

      {toast && (
        <div className="bg-emerald-600 text-white text-xs sm:text-sm font-medium px-6 py-2 text-center">
          {toast}
        </div>
      )}

      <div className="flex-1 flex flex-col lg:flex-row">
        {/* Sidebar Navigation */}
        <aside className="lg:w-64 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 p-3 lg:p-4 shrink-0">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-3 mb-2">
            Platform Pages
          </div>
          <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const roleMatch = !item.roles || !currentUser || item.roles.includes(currentUser.Role);
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/projects/1'}
                  className={({ isActive }) =>
                    `flex items-center justify-between gap-2.5 px-3 py-2 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap transition ${
                      isActive
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : item.highlight
                        ? 'text-indigo-700 bg-indigo-50/70 hover:bg-indigo-100/80'
                        : roleMatch
                        ? 'text-slate-700 hover:bg-slate-100'
                        : 'text-slate-400 hover:bg-slate-50'
                    }`
                  }
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {item.highlight && (
                    <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-white/80 text-indigo-700 border border-indigo-200 hidden lg:inline">
                      Core
                    </span>
                  )}
                </NavLink>
              );
            })}
          </nav>

          {currentUser && (
            <div className="hidden lg:block mt-6 p-3 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Active Session
              </div>
              <div className="text-sm font-bold text-slate-900 mt-1">{currentUser.FullName}</div>
              <div className="text-xs text-slate-500">{currentUser.Email}</div>
              <div className="mt-2 flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-indigo-100 text-indigo-700">
                  {currentUser.Role}
                </span>
                {currentUser.CompanyName && (
                  <span className="text-[11px] text-slate-500 truncate">{currentUser.CompanyName}</span>
                )}
              </div>
              <div className="mt-3 pt-2.5 border-t border-slate-200 text-[11px] text-slate-500 leading-relaxed">
                Tip: Switch between <strong>Amaya (Client)</strong> and <strong>Kavindu (Freelancer)</strong> above to demo proposals, v1/v2 submissions, revisions, and payments.
              </div>
            </div>
          )}
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
