import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock, CreditCard, FilePlus2, FolderKanban, Users } from 'lucide-react';
import { apiRequest, formatDate, formatDateTime, formatLKR } from '../api';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';

export default function ClientDashboard() {
  const { currentUser, users, switchUser } = useAuth();
  const clientId = currentUser?.Role === 'Client' ? currentUser.UserId : 1;
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest(`/dashboards/client/${clientId}`);
      setData(res);
    } finally {
      setLoading(false);
    }
  }, [clientId]);

  useEffect(() => {
    load();
  }, [load]);

  const clients = users.filter((u) => u.Role === 'Client');

  if (loading || !data) {
    return <div className="p-8 text-center text-sm text-slate-500">Loading Client Dashboard...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Client Dashboard</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            {data.client.CompanyName} · {data.client.FullName} ({data.client.Industry})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {currentUser?.Role !== 'Client' && clients.length > 0 && (
            <button
              type="button"
              onClick={() => switchUser(clients[0].UserId)}
              className="px-3 py-2 rounded-lg border border-amber-300 bg-amber-50 text-amber-800 text-xs font-semibold cursor-pointer"
            >
              Switch to Client ({clients[0].FullName})
            </button>
          )}
          <Link
            to="/post-project"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition"
          >
            <FilePlus2 className="w-4 h-4" />
            Post a Project
          </Link>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs font-semibold text-slate-500 uppercase">My Projects</div>
          <div className="text-2xl font-extrabold font-mono text-slate-900 mt-1">{data.myProjects.length}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs font-semibold text-slate-500 uppercase">Open Proposals</div>
          <div className="text-2xl font-extrabold font-mono text-indigo-600 mt-1">{data.openProposals.length}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs font-semibold text-slate-500 uppercase">Milestones Awaiting Review</div>
          <div className="text-2xl font-extrabold font-mono text-amber-600 mt-1">{data.awaitingReview.length}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs font-semibold text-slate-500 uppercase">Outstanding Payments</div>
          <div className="text-2xl font-extrabold font-mono text-rose-600 mt-1">
            {formatLKR(data.outstandingPayments.reduce((acc, p) => acc + Number(p.BalanceDueLKR), 0))}
          </div>
        </div>
      </div>

      {/* Section 1: My Projects */}
      <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <FolderKanban className="w-4 h-4 text-indigo-600" />
            My Projects
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Project</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Freelancer</th>
                <th className="px-4 py-3">Milestones</th>
                <th className="px-4 py-3">Paid / Balance</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.myProjects.map((p) => (
                <tr key={p.ProjectId} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3.5">
                    <div className="font-bold text-slate-900">{p.ProjectTitle}</div>
                    <div className="text-xs text-slate-500">{p.ServiceName} · Due {formatDate(p.DeadlineDate)}</div>
                  </td>
                  <td className="px-4 py-3.5"><StatusBadge status={p.ProjectStatus} /></td>
                  <td className="px-4 py-3.5 text-slate-700">{p.FreelancerName || <span className="text-slate-400">Unassigned</span>}</td>
                  <td className="px-4 py-3.5 font-mono text-xs">
                    {p.TotalMilestones > 0 ? `${p.ApprovedMilestones}/${p.TotalMilestones} approved` : `${p.OpenProposalCount} proposals`}
                  </td>
                  <td className="px-4 py-3.5 font-mono text-xs">
                    <span className="text-emerald-700 font-semibold">{formatLKR(p.AmountPaidLKR)}</span>
                    <div className="text-slate-500">Bal: {formatLKR(p.BalanceDueLKR)}</div>
                  </td>
                  <td className="px-5 py-3.5 text-right space-x-2 whitespace-nowrap">
                    {p.ProjectStatus === 'Open' && (
                      <Link
                        to={`/projects/${p.ProjectId}/proposals`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 text-xs font-semibold"
                      >
                        Compare Proposals
                      </Link>
                    )}
                    <Link
                      to={`/projects/${p.ProjectId}/workspace`}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 text-white hover:bg-slate-800 text-xs font-semibold"
                    >
                      Workspace
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Open Proposals */}
        <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Users className="w-4 h-4 text-indigo-600" />
              Open Proposals
            </h2>
          </div>
          {data.openProposals.length === 0 ? (
            <p className="text-xs text-slate-500">No pending proposals on open projects.</p>
          ) : (
            data.openProposals.map((pr) => (
              <div key={pr.ProposalId} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                <div className="text-xs font-bold text-slate-900">{pr.ProjectTitle}</div>
                <div className="text-xs text-slate-600">
                  {pr.FreelancerName} · ★ {Number(pr.AverageRating || 0).toFixed(1)}
                </div>
                <div className="flex items-center justify-between pt-1">
                  <span className="font-mono text-xs font-bold text-indigo-700">{formatLKR(pr.QuotedAmountLKR)}</span>
                  <Link
                    to={`/projects/${pr.ProjectId}/proposals`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
                  >
                    Compare <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            ))
          )}
        </section>

        {/* Milestones Awaiting Review */}
        <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Clock className="w-4 h-4 text-amber-600" />
            Milestones Awaiting Review
          </h2>
          {data.awaitingReview.length === 0 ? (
            <p className="text-xs text-slate-500">No milestones currently awaiting client review.</p>
          ) : (
            data.awaitingReview.map((m) => (
              <div key={m.MilestoneId} className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 space-y-1.5">
                <div className="text-xs font-bold text-slate-900">{m.ProjectTitle}</div>
                <div className="text-xs text-slate-700">
                  M{m.SequenceOrder}: {m.MilestoneTitle} (v{m.VersionNumber})
                </div>
                {m.TestResultMetric && (
                  <div className="text-[11px] font-mono text-sky-700 font-semibold">Metric: {m.TestResultMetric}</div>
                )}
                <div className="flex items-center justify-between pt-1">
                  <span className="text-[11px] text-slate-500">{formatDateTime(m.SubmittedAt)}</span>
                  <Link
                    to={`/projects/${m.ProjectId}/workspace`}
                    className="text-xs font-semibold text-indigo-700 hover:underline"
                  >
                    Review in Workspace →
                  </Link>
                </div>
              </div>
            ))
          )}
        </section>

        {/* Outstanding Payments */}
        <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-rose-600" />
            Outstanding Payments
          </h2>
          {data.outstandingPayments.length === 0 ? (
            <p className="text-xs text-slate-500">All approved milestones are settled.</p>
          ) : (
            data.outstandingPayments.map((op) => (
              <div key={op.MilestoneId} className="p-3 rounded-xl bg-rose-50/60 border border-rose-200 space-y-1.5">
                <div className="text-xs font-bold text-slate-900">{op.ProjectTitle}</div>
                <div className="text-xs text-slate-700">{op.MilestoneTitle} · {op.FreelancerName}</div>
                <div className="flex items-center justify-between pt-1">
                  <span className="font-mono text-xs font-bold text-rose-700">Due: {formatLKR(op.BalanceDueLKR)}</span>
                  <Link
                    to={`/projects/${op.ProjectId}/workspace`}
                    className="text-xs font-semibold text-indigo-700 hover:underline"
                  >
                    Record Payment →
                  </Link>
                </div>
              </div>
            ))
          )}
        </section>
      </div>
    </div>
  );
}
